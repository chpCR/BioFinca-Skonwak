import { readFile } from "node:fs/promises";
import { preview, loadEnv } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4184, strictPort: true },
});
let browser;
try {
  const host = new URL(loadEnv("production", process.cwd()).VITE_SUPABASE_URL)
    .hostname;
  browser = await chromium.launch({ channel: "chrome", headless: true });
  for (const role of ["admin", "consulta", "administrador_finca"]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(5000);
    const users = [
      { correo: "a@example.org", rol: "admin", activo: true, verificado: true },
    ];
    let calls = 0;
    await page.route("https://**/*", (route) => {
      const req = route.request(),
        path = new URL(req.url()).pathname;
      let json = [];
      if (path.endsWith("/registrar_salida")) json = true;
      if (path.endsWith("/historial_seguridad"))
        json = [
          {
            id: 1,
            fecha: new Date().toISOString(),
            evento: "autorizar",
            resultado: "Confirmado",
            token: "NEVER_EXPORT",
            anterior: { rol: "consulta", password: "NEVER_EXPORT" },
          },
        ];
      if (path.endsWith("/acceso_skonwak") || path.endsWith("/validar_ingreso"))
        json = role;
      if (path.endsWith("/mis_fincas"))
        json = [
          { id_finca: 1, rol: role },
          { id_finca: 2, rol: "consulta" },
        ];
      if (path.endsWith("/fincas"))
        json = [
          { id_finca: 1, nombre: "Ribera" },
          { id_finca: 2, nombre: "Bosque" },
        ];
      if (path.endsWith("/usuarios_skonwak")) {
        calls++;
        json = users;
      }
      if (path.endsWith("/gestionar_acceso")) {
        const { p_correo, p_accion, p_finca, p_rol } = req.postDataJSON();
        if (p_accion === "autorizar")
          users.push({
            correo: p_correo,
            rol: p_rol,
            id_finca: p_finca,
            activo: true,
            verificado: false,
          });
        else if (p_accion === "cambiar") users[1].rol = p_rol;
        else users[1].activo = p_accion === "reactivar";
      }
      return route.fulfill({ json });
    });
    await page.addInitScript(
      (key) =>
        localStorage.setItem(
          key,
          JSON.stringify({
            access_token: "mock",
            refresh_token: "mock",
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            user: { id: "mock", email: "a@example.org" },
          }),
        ),
      "sb-" + host.split(".")[0] + "-auth-token",
    );
    await page.goto("http://127.0.0.1:4184/administracion/usuarios");
    if (role !== "admin") {
      await page.waitForURL("**/dashboard");
      assert.equal(calls, 0);
      assert.equal(
        await page.locator('a[href="/administracion/usuarios"]').count(),
        0,
      );
      await page.getByRole("button", { name: "Menú" }).click();
      await page.locator('a[href="/fincas"]').click();
      await page.waitForURL("**/fincas");
      await page
        .getByText(/Ribera/)
        .filter({ visible: true })
        .first()
        .waitFor();
      const parcel = page.getByRole("button", { name: "Parcela", exact: true });
      assert.equal(await parcel.count(), role === "consulta" ? 0 : 1);
      assert.equal(
        await page.getByRole("button", { name: "Finca", exact: true }).count(),
        0,
      );
      await page.getByLabel("Finca de trabajo").selectOption("2");
      await page.getByRole("heading", { name: "Bosque" }).waitFor();
      assert.equal(await parcel.count(), 0);
      await page.context().setOffline(true);
      await page.getByText("Sesión bloqueada").waitFor();
      assert.equal(await page.getByText(/Bosque/).count(), 0);
      await page.context().setOffline(false);
      await page.getByRole("heading", { name: "Bosque" }).waitFor();
      continue;
    }
    page.on("dialog", (d) => d.accept());
    await page.getByText("Protegida").waitFor();
    await page.getByLabel("Correo electrónico").fill("b@example.org");
    await page.getByLabel("Finca de destino").selectOption("1");
    await page.getByLabel("Rol a asignar").selectOption("administrador_finca");
    for (const name of ["Asignar acceso", "Suspender", "Reactivar"]) {
      await page.getByRole("button", { name, exact: true }).click();
      await page
        .locator("article")
        .filter({ hasText: "b@example.org" })
        .getByRole("button", {
          name: name === "Suspender" ? "Reactivar" : "Suspender",
        })
        .waitFor();
    }
    assert.equal(users[1].activo, true);
    assert.equal(users[1].id_finca, 1);
    assert.equal(users[1].rol, "administrador_finca");
    await page.getByRole("button", { name: "Pasar a consulta" }).click();
    await page
      .getByRole("button", { name: "Hacer administrador de finca" })
      .waitFor();
    assert.equal(users[1].rol, "consulta");
    await page.getByRole("button", { name: "Menú" }).click();
    await page.locator('a[href="/administracion/seguridad"]').click();
    await page.getByText(/autorizar · Confirmado/).waitFor();
    const downloading = page.waitForEvent("download");
    await page.getByText("Descargar página JSON").click();
    const json = await readFile(await (await downloading).path(), "utf8");
    assert.match(json, /consulta/);
    assert.doesNotMatch(json, /NEVER_EXPORT/);
    await page.evaluate(() =>
      sessionStorage.setItem("bf:last:mock", String(Date.now() - 14 * 60000)),
    );
    await page.getByRole("alertdialog").waitFor();
    await page.getByText("Continuar", { exact: true }).click();
    await page.getByRole("alertdialog").waitFor({ state: "hidden" });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  console.log("OK · administración móvil y bloqueo de consulta");
} finally {
  await browser?.close();
  server.httpServer.close();
}
