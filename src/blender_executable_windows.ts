import * as path from 'path';
import * as fs from 'fs';


async function getDirectories(path_: string): Promise<string[]> {
    const entries = await fs.promises.readdir(path_);

    const directories: string[] = [];
    for (const name of entries) {
        const stats = await fs.promises.stat(path.join(path_, name));
        if (stats.isDirectory()) {
            directories.push(name);
        }
    }

    return directories;
}

// todo read from registry Blender installation path
const programFilesPaths: string[] = [
    process.env.ProgramFiles || "C:\\Program Files",
    process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)",
];


async function getSteamBlenderDirectories(): Promise<string[]> {
    const libraries = new Set<string>();
    for (const root of programFilesPaths) {
        const steam = path.join(root, "Steam");
        libraries.add(steam);

        // Steam lists additional libraries, including ones on other drives, in this file.
        const config = path.join(steam, "steamapps", "libraryfolders.vdf");
        const contents = await fs.promises.readFile(config, 'utf8').catch(() => '');
        for (const match of contents.matchAll(/^\s*"path"\s+"([a-z]:[\\/][^"\r\n]*)"/gim)) {
            libraries.add(path.normalize(match[1].replace(/\\\\/g, '\\')));
        }
    }
    return Array.from(libraries, library => path.join(library, "steamapps", "common", "Blender"));
}

export async function getBlenderWindows(): Promise<string[]> {
    const blenders: string[] = [];
    const dirsToCheck: string[] = [];
    for (const root of programFilesPaths) {
        const typicalPath = path.join(root, "Blender Foundation");
        const dirs = await getDirectories(typicalPath).catch((err: NodeJS.ErrnoException) => []);
        dirsToCheck.push(...dirs.map(dir => path.join(typicalPath, dir)));
    }

    dirsToCheck.push(...await getSteamBlenderDirectories());

    const exe = "blender.exe";
    for (const folder of dirsToCheck) {
        const executable = path.join(folder, exe);
        const stats = await fs.promises.stat(executable).catch((err: NodeJS.ErrnoException) => undefined);
        if (stats === undefined) {
            continue;
        }
        if (stats.isFile()) {
            blenders.push(executable);
        }
    }

    return blenders;
}