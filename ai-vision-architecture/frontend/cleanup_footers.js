const fs = require('fs');
const path = require('path');

const srcDir = 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src';
const pagesDir = path.join(srcDir, 'pages');
const compDir = path.join(srcDir, 'components');

const getFiles = (dir) => {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat && stat.isDirectory()) {
            results = results.concat(getFiles(filePath));
        } else if (filePath.endsWith('.jsx')) {
            results.push(filePath);
        }
    });
    return results;
};

const allFiles = getFiles(srcDir);

allFiles.forEach(filePath => {
    // Skip AidenBadgeFooter itself and App.jsx where we just added it
    if (filePath.includes('AidenBadgeFooter.jsx') || filePath.endsWith('App.jsx')) return;

    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    // Remove AidenBadgeFooter imports
    if (content.includes('import AidenBadgeFooter')) {
        content = content.replace(/import AidenBadgeFooter from [^;]+;/g, '');
        changed = true;
    }

    // Remove Footer imports
    if (content.includes('import Footer from')) {
        content = content.replace(/import Footer from [^;]+;/g, '');
        changed = true;
    }

    // Remove AidenBadgeFooter usages (various forms)
    if (content.includes('<AidenBadgeFooter')) {
        content = content.replace(/<AidenBadgeFooter\s*\/>/g, '');
        content = content.replace(/<AidenBadgeFooter\s*><\/AidenBadgeFooter>/g, '');
        changed = true;
    }

    // Remove Footer usages (various forms)
    if (content.includes('<Footer')) {
        content = content.replace(/<Footer\s*\/>/g, '');
        content = content.replace(/<Footer\s+[^>]*\/>/g, '');
        content = content.replace(/<Footer\s*><\/Footer>/g, '');
        changed = true;
    }

    if (changed) {
        console.log('Cleaned:', filePath);
        fs.writeFileSync(filePath, content);
    }
});
