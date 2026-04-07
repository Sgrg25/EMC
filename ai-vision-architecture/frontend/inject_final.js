import fs from 'fs';
import path from 'path';

const pagesDir = 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src/pages';
const compDir = 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src/components';

const dashboards = [
    'AdminDashboard.jsx',
    'OrganizerDashboard.jsx',
    'AttendeeDashboard.jsx'
];
const normalPages = [
    'EventRegistration.jsx',
    'AttendeeRegistration.jsx',
    'NewUploadPage.jsx',
    'AddPhotographer.jsx',
    'OrganizerEventsPage.jsx',
    'PhotoClusteringPage.jsx',
    'LandingPage.jsx'
];
const compPages = ['PaymentView.jsx'];

function ensureImport(content, relativePath) {
    if (content.includes('<AidenBadgeFooter />')) return content;
    if (!content.includes('AidenBadgeFooter')) {
        // Try to insert after the last import
        const lastImportIndex = content.lastIndexOf('import ');
        if (lastImportIndex !== -1) {
            const endOfLine = content.indexOf(';', lastImportIndex);
            if (endOfLine !== -1) {
                return content.slice(0, endOfLine + 1) + "\nimport AidenBadgeFooter from '" + relativePath + "';" + content.slice(endOfLine + 1);
            }
        }
        // Fallback to top
        return "import AidenBadgeFooter from '" + relativePath + "';\n" + content;
    }
    return content;
}

// dashboards usually have a fixed container and a scrollable child
dashboards.forEach(f => {
    let p = path.join(pagesDir, f);
    if (!fs.existsSync(p)) return;
    let content = fs.readFileSync(p, 'utf8');
    if (content.includes('<AidenBadgeFooter />')) return;

    content = ensureImport(content, '../components/layout/AidenBadgeFooter');

    // Find the end of the scrollable container. 
    // Usually it's the last </div> before the modals or before the end of the return
    // In these dashboards, the return usually ends with several </div>s
    const lastDiv = content.lastIndexOf('</div>');
    if (lastDiv !== -1) {
        // Insert before the last div of the main return block
        content = content.substring(0, lastDiv) + '\n                <AidenBadgeFooter />\n            ' + content.substring(lastDiv);
        fs.writeFileSync(p, content);
        console.log('Injected into dashboard:', f);
    }
});

normalPages.forEach(f => {
    let p = path.join(pagesDir, f);
    if (!fs.existsSync(p)) return;
    let content = fs.readFileSync(p, 'utf8');
    if (content.includes('<AidenBadgeFooter />')) return;

    content = ensureImport(content, '../components/layout/AidenBadgeFooter');

    const lastDiv = content.lastIndexOf('</div>');
    if (lastDiv !== -1) {
        content = content.substring(0, lastDiv) + '\n            <AidenBadgeFooter />\n        ' + content.substring(lastDiv);
        fs.writeFileSync(p, content);
        console.log('Injected into page:', f);
    }
});

compPages.forEach(f => {
    let p = path.join(compDir, f);
    if (!fs.existsSync(p)) return;
    let content = fs.readFileSync(p, 'utf8');
    if (content.includes('<AidenBadgeFooter />')) return;

    // For components in the src/components folder, the relative path to 
    // src/components/layout/AidenBadgeFooter.jsx is ./layout/AidenBadgeFooter
    content = ensureImport(content, './layout/AidenBadgeFooter');

    const lastDiv = content.lastIndexOf('</div>');
    if (lastDiv !== -1) {
        content = content.substring(0, lastDiv) + '\n            <AidenBadgeFooter />\n        ' + content.substring(lastDiv);
        fs.writeFileSync(p, content);
        console.log('Injected into component:', f);
    }
});
