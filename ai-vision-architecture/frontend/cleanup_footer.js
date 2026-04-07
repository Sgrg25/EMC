import fs from 'fs';
import path from 'path';

const pagesDir = 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src/pages';
const compDir = 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src/components';

const allFiles = [
    ...fs.readdirSync(pagesDir).map(f => path.join(pagesDir, f)),
    ...fs.readdirSync(path.join(compDir, 'layout')).map(f => path.join(compDir, 'layout', f)),
    ...fs.readdirSync(compDir).filter(f => f.endsWith('.jsx')).map(f => path.join(compDir, f))
];

allFiles.forEach(filePath => {
    if (!fs.existsSync(filePath) || fs.lstatSync(filePath).isDirectory()) return;
    let content = fs.readFileSync(filePath, 'utf8');
    if (content.includes('AidenBadgeFooter')) {
        console.log('Cleaning:', filePath);
        // Remove the import line more precisely
        content = content.split('\n').filter(line => !line.includes('import AidenBadgeFooter')).join('\n');
        // Remove the component usage
        content = content.replace(/\s*<AidenBadgeFooter \/>/g, '');
        fs.writeFileSync(filePath, content);
    }
});
console.log('Cleanup complete.');
