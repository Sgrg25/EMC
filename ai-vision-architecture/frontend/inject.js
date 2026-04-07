import fs from 'fs';
import path from 'path';

const dir = 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src/pages';
const files = [
    'AdminDashboard.jsx',
    'OrganizerDashboard.jsx',
    'AttendeeDashboard.jsx',
    'PhotographerDashboard.jsx',
    'PhotographerEventPage.jsx',
    'EventRegistration.jsx',
    'AttendeeRegistration.jsx',
    'NewUploadPage.jsx',
    'AddPhotographer.jsx',
    'PaymentView.jsx', // in components
    'OrganizerEventsPage.jsx',
    'PhotoClusteringPage.jsx',
];

files.forEach(f => {
    const isComponent = f === 'PaymentView.jsx';
    const filePath = path.join(isComponent ? 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src/components' : dir, f);
    if (!fs.existsSync(filePath)) return;

    let content = fs.readFileSync(filePath, 'utf8');

    if (content.includes('<AidenBadgeFooter />')) return; // already done

    const relativePath = isComponent ? '../components/layout/AidenBadgeFooter' : '../components/layout/AidenBadgeFooter';

    // Import
    if (!content.includes('AidenBadgeFooter')) {
        if (content.includes('import React')) {
            content = content.replace(/import React[^;]*;/, "$&\nimport AidenBadgeFooter from '" + relativePath + "';");
        } else {
            content = "import AidenBadgeFooter from '" + relativePath + "';\n" + content;
        }
    }

    // Insert before modals
    const modalRe = /(<\/div>\s*)(?=\{\s*show[A-Za-z]+Modal\s*&&\s*\()/;
    if (modalRe.test(content)) {
        content = content.replace(modalRe, "<AidenBadgeFooter />\n$1");
    } else {
        // Insert at end
        const endRe = /(<\/div>\s*\)\s*;)/;
        if (endRe.test(content)) {
            content = content.replace(endRe, "<AidenBadgeFooter />\n$1");
        } else {
            const endRe2 = /(<\/div\s*>\s*\)\s*;)/;
            content = content.replace(endRe2, "<AidenBadgeFooter />\n$1");
        }
    }

    fs.writeFileSync(filePath, content);
});
console.log('Fixed pages implicitly!');
