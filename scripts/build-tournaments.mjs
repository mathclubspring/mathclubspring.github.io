// Standalone Object Storage directory. Keep game assets on the same origin
// and point the club navigation back to the main site.
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";

const output = "_yandex/tournaments";
await mkdir(output, { recursive: true });

const page = await readFile("_site/games/tournaments/index.html", "utf8");
const html = page
  .replaceAll("/assets/pages/tournaments/", "./")
  .replace('href="/assets/site.css"', 'href="./site.css"')
  .replaceAll('href="/', 'href="https://mathclubspring.github.io/');
const css = await readFile("_site/assets/site.css", "utf8");
await writeFile(`${output}/site.css`, css.replaceAll("/assets/fonts/", "./"));

for (const file of ["trainer.css", "trainer.js", "engine.js", "tasks.js"]) {
  await copyFile(`_site/assets/pages/tournaments/${file}`, `${output}/${file}`);
}
for (const file of ["InterVariable.woff2", "InterVariable-Italic.woff2", "Inter-LICENSE.txt"]) {
  await copyFile(`_site/assets/fonts/${file}`, `${output}/${file}`);
}
await copyFile("_site/assets/share/tournaments.png", `${output}/preview.png`);
await writeFile(`${output}/index.html`, html);
