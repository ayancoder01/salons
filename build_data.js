const fs = require('fs');
const path = require('path');

const rootDir = __dirname;
const salons = [];

const folders = fs.readdirSync(rootDir).filter(f => fs.statSync(path.join(rootDir, f)).isDirectory());

folders.forEach(folder => {
    // Skip internal folders
    if (folder.startsWith('.') || folder === 'node_modules') return;

    const folderPath = path.join(rootDir, folder);
    let mdFile = path.join(folderPath, 'details.md');
    if (!fs.existsSync(mdFile)) {
        mdFile = path.join(folderPath, `${folder}.md`);
    }

    if (fs.existsSync(mdFile)) {
        const content = fs.readFileSync(mdFile, 'utf-8');
        const lines = content.split('\n').filter(l => l.trim() !== '');
        const name = lines[0] ? lines[0].replace(/^#\s*/, '').trim() : folder;
        const preview = lines.find(l => !l.startsWith('#')) || '';

        // Find images
        let assetDir = path.join(folderPath, 'asset');
        if (!fs.existsSync(assetDir)) {
            assetDir = path.join(folderPath, folder);
        }

        let images = [];
        if (fs.existsSync(assetDir) && fs.statSync(assetDir).isDirectory()) {
            images = fs.readdirSync(assetDir).filter(f => /\.(jpg|jpeg|png|gif|webp)$/i.test(f));
        }

        const imageRoot = path.relative(rootDir, assetDir).replace(/\\/g, '/');

        // Assign unique theme and layout for variety
        const themes = ['theme-luxury', 'theme-minimal', 'theme-editorial'];
        const layouts = ['layout-split-left', 'layout-split-right', 'layout-hero-stack'];
        
        const theme = themes[salons.length % themes.length];
        const layout = layouts[salons.length % layouts.length];

        salons.push({
            id: folder,
            name: name,
            preview: preview.substring(0, 100) + '...',
            mdPath: path.relative(rootDir, mdFile).replace(/\\/g, '/'),
            imageRoot: imageRoot,
            images: images,
            theme: theme,
            layout: layout
        });
    }
});

fs.writeFileSync(path.join(rootDir, 'salons.json'), JSON.stringify(salons, null, 2));
console.log(`Generated salons.json with ${salons.length} entries.`);
