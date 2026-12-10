// Empacota somente a biblioteca versionada, inclusive quando há PDFs,
// textos extraídos ou arquivos de trabalho locais na pasta de ingestão.
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const files = execFileSync("git", ["ls-files", "-z", "--", "content"], { encoding: "utf8" });
const audioSizes = {};
for (const file of files.split("\0").filter(Boolean)) {
  const target = join(".open-next/assets", file);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(file, target);
  if (/\.(mp3|m4a|ogg|wav)$/i.test(file)) {
    audioSizes["/" + file.split("/").map(encodeURIComponent).join("/")] = (await stat(target)).size;
  }
}
await writeFile(".open-next/audio-sizes.json", JSON.stringify(audioSizes));
