import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4182, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const p = await browser.newPage({ viewport: { width: 1320, height: 900 } });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => console.log(e.message));
  await p.route("https://**/*", (r) => r.abort());
  await p.goto("http://127.0.0.1:4182");
  await p.getByText("Google pendiente de configuración").waitFor();
  if (process.env.TEST_GOOGLE_MOCK === "1") {
    await p.route("**/auth/v1/settings", (r) =>
      r.fulfill({ json: { external: { google: true } } }),
    );
    await p.reload();
    await p.getByRole("button", { name: "Entrar con Google" }).waitFor();
    const auth = p.waitForRequest((r) =>
      r.url().includes("/auth/v1/authorize?"),
    );
    await p.route("**/auth/v1/authorize?*", (r) =>
      r.fulfill({ body: "OAuth simulado" }),
    );
    await p.getByRole("button", { name: "Entrar con Google" }).click();
    const params = new URL((await auth).url()).searchParams;
    assert.equal(params.get("provider"), "google");
    assert.equal(params.get("redirect_to"), "http://127.0.0.1:4182/dashboard");
    await p.goto("http://127.0.0.1:4182/login");
  }
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const nav = (path) => p.locator('nav a[href="/' + path + '"]').click();
  await click("Entrar como usuario demo");
  await p.waitForSelector(".metrics", { timeout: 25000 }).catch(async (e) => {
    console.log(await p.locator("body").innerText());
    throw e;
  });
  await nav("recetas");
  await click("Ficha");
  await p.locator("dialog select").first().selectOption("1");
  await p.locator("dialog select").last().selectOption("BIOINSUMO");
  await p.locator("dialog input[type=text]").first().fill("Mineral cálcico");
  await p.locator("dialog input[type=number]").fill("5");
  await p.locator("dialog input[type=text]").nth(1).fill("L");
  await click("Guardar registro");
  await p.locator("input[type=search]").fill("calcico");
  await p.getByText("Mineral cálcico", { exact: true }).waitFor();
  await p.getByLabel("Envases", { exact: true }).fill("3");
  await p.getByLabel(/Precio por envase/).fill("1200");
  await click("Registrar existencias");
  assert.equal(await p.getByLabel(/Cantidad recibida/).inputValue(), "15");
  assert.equal(await p.getByLabel(/Materiales/).inputValue(), "3600");
  await click("Cerrar");
  await click("Editar ficha");
  await p.locator("dialog input").first().fill("Mineral cálcico revisado");
  await click("Guardar registro");
  await p.getByText("Mineral cálcico revisado", { exact: true }).waitFor();
  for (const path of [
    "fincas",
    "recetas",
    "biofabrica",
    "bitacora",
    "suelos",
    "aplicaciones",
  ]) {
    await nav(path);
    await p.waitForURL("**/" + path);
    assert.equal(await p.locator("h1").count(), 1);
  }
  await click("Aplicación");
  const selects = p.locator("dialog select");
  await selects.nth(0).selectOption("1");
  await selects.nth(1).selectOption("1");
  await p.locator("dialog input[type=number]").first().fill("2");
  await p.locator("dialog input[type=text]").nth(1).fill("Prueba de campo");
  await click("Guardar registro");
  await p.getByText(/Prueba de campo/).waitFor();
  assert.match(await p.locator("main").innerText(), /4[\s.,]?300/);
  await nav("biofabrica");
  await p.getByText(/32 de 40/).waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "dashboard",
    "fincas",
    "recetas",
    "biofabrica",
    "aplicaciones",
    "bitacora",
    "suelos",
  ]) {
    await click("Menú");
    await nav(path);
    await p.waitForURL("**/" + path);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    );
  }
  console.log("OK · Chrome, 7 rutas, costo y saldo, móvil");
} finally {
  await browser?.close();
  server.httpServer.close();
}
