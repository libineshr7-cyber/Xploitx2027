'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FRONTEND = path.join(ROOT, 'frontend');
const PUBLIC = path.join(ROOT, 'public');

function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

function copyFlatDir(srcDir, dstDir, filterFn = null) {
    if (!fs.existsSync(srcDir)) return 0;
    ensureDir(dstDir);
    let count = 0;
    for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
        if (!ent.isFile()) continue;
        if (filterFn && !filterFn(ent.name)) continue;
        fs.copyFileSync(path.join(srcDir, ent.name), path.join(dstDir, ent.name));
        count++;
    }
    return count;
}

function copyDirRecursive(srcDir, dstDir) {
    if (!fs.existsSync(srcDir)) return 0;
    ensureDir(dstDir);
    let count = 0;
    for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
        const srcPath = path.join(srcDir, ent.name);
        const dstPath = path.join(dstDir, ent.name);
        if (ent.isDirectory()) {
            count += copyDirRecursive(srcPath, dstPath);
        } else if (ent.isFile()) {
            fs.copyFileSync(srcPath, dstPath);
            count++;
        }
    }
    return count;
}

ensureDir(PUBLIC);

let copied = 0;
copied += copyFlatDir(path.join(FRONTEND, 'pages'), PUBLIC, (name) => /\.html$/i.test(name));
copied += copyFlatDir(FRONTEND, PUBLIC, (name) => /\.(html|txt|xml)$/i.test(name));
copied += copyFlatDir(path.join(FRONTEND, 'css'), PUBLIC);
copied += copyFlatDir(path.join(FRONTEND, 'js'), PUBLIC);
copied += copyFlatDir(path.join(FRONTEND, 'assets', 'brand'), PUBLIC);
copied += copyFlatDir(path.join(FRONTEND, 'assets', 'team'), PUBLIC);
copied += copyFlatDir(path.join(FRONTEND, 'assets', 'sponsors'), PUBLIC);
copied += copyFlatDir(path.join(FRONTEND, 'assets', 'docs'), PUBLIC);
copied += copyDirRecursive(path.join(FRONTEND, 'assets', 'gallery'), path.join(PUBLIC, 'gallery'));
copied += copyDirRecursive(path.join(FRONTEND, 'assets', 'tracks'), path.join(PUBLIC, 'tracks'));

// Keep backend/assets script fallbacks in sync when directory exists
const backendAssets = path.join(ROOT, 'backend', 'assets');
if (fs.existsSync(backendAssets)) {
    for (const jsName of ['register.js', 'script.js']) {
        const srcJs = path.join(FRONTEND, 'js', jsName);
        if (fs.existsSync(srcJs)) {
            fs.copyFileSync(srcJs, path.join(backendAssets, jsName));
        }
    }
}

console.log(`Synced ${copied} frontend files to public/ cleanly.`);
