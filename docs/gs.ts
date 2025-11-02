/**
 * gs.ts
 *
 * A simple CLI tool that scans the project directory
 * and writes a Markdown file showing folder structure.
 *
 * Usage:
 *   bun run gs --files=true
 */

import { readdirSync, statSync, writeFileSync } from "fs";
import { join } from "path";

interface Options {
  files: boolean;
  ignore: string[];
}

// Recursive function to build the tree
function buildTree(dir: string, prefix = "", opts: Options): string {
  let tree = "";
  const entries = readdirSync(dir);

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);

    if (opts.ignore.includes(entry)) continue;

    if (stats.isDirectory()) {
      tree += `${prefix}📁 **${entry}/**\n`;
      tree += buildTree(fullPath, prefix + "   ", opts);
    } else if (opts.files) {
      tree += `${prefix}📄 ${entry}\n`;
    }
  }

  return tree;
}

// Main generator function
function generateStructure(opts: Options) {
  const rootDir = process.cwd();
  console.log(`Scanning project at: ${rootDir}`);

  const tree = buildTree(rootDir, "", opts);
  const output = `# 📂 Project Structure\n\n${tree}`;

  const outputPath = join(rootDir, "docs/structure.md");
  writeFileSync(outputPath, output, "utf-8");

  console.log(`✅ structure.md generated successfully at ${outputPath}`);
}

// CLI argument parser
const args = process.argv.slice(2);
const files =
  args.find((arg) => arg.includes("--files"))?.split("=")[1] === "true";

generateStructure({ files, ignore: ["node_modules", ".git", "dist", "build"] });
