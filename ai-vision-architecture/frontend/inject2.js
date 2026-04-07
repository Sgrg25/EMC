const fs = require('fs');
const path = require('path');

const pagesDir = 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src/pages';
const compDir = 'd:/photoclustering/photo-clustering/ai-vision-architecture/frontend/src/components';

const dashboards = ['AdminDashboard.jsx', 'OrganizerDashboard.jsx', 'AttendeeDashboard.jsx'];
const normalPages = [
    'EventRegistration.jsx',
    'AttendeeRegistration.jsx',
    'NewUploadPage.jsx',
    'AddPhotographer.jsx',
    'OrganizerEventsPage.jsx',
    'PhotoClusteringPage.jsx'
];
const compPages = ['PaymentView.jsx'];

function ensureImport(content, relativePath) {
    if (content.includes('<AidenBadgeFooter />')) return content;
    if (!content.includes('AidenBadgeFooter')) {
        return content.replace(/import React[^;]*;/, "$&\nimport AidenBadgeFooter from '" + relativePath + "';");
    }
    return content;
}

[...dashboards].forEach(f => {
    let p = path.join(pagesDir, f);
    if (!fs.existsSync(p)) return;
    let content = fs.readFileSync(p, 'utf8');
    if (content.includes('<AidenBadgeFooter />')) return;

    content = ensureImport(content, '../components/layout/AidenBadgeFooter');

    const matchStr = "overflowY: 'auto'";
    const idx = content.indexOf(matchStr);
    if (idx !== -1) {
        const modalsStart = content.substring(idx).search(/\{\s*show[a-zA-Z]+Modal\s*&&/);
        if (modalsStart !== -1) {
            const actualModalsStart = idx + modalsStart;
            let divEnd = content.lastIndexOf('</div>', actualModalsStart);
            if (divEnd !== -1) {
                // Check if it's actually </div>)} which closes something else
                // We just insert right before the </div> that precedes the modals. 
                // Wait, if it's </div>)}, the lastIndexOf gets the `</div>` from `</div>)}`.
                // Actually, let's step back until we hit a plain `</div>` or `</div>\n` that is not part of `</div>)}`
                let searchEnd = actualModalsStart;
                while (true) {
                    divEnd = content.lastIndexOf('</div>', searchEnd);
                    if (divEnd === -1) break;
                    // check next chars
                    const nxt = content.substring(divEnd + 6, divEnd + 8);
                    if (nxt === ')}' || nxt === ' )') {
                        searchEnd = divEnd - 1; // keep looking back
                    } else {
                        break;
                    }
                }

                if (divEnd !== -1) {
                    content = content.substring(0, divEnd) + '\n                <AidenBadgeFooter />\n            ' + content.substring(divEnd);
                    fs.writeFileSync(p, content);
                    console.log('Fixed', f);
                }
            }
        }
    }
});

[...normalPages].forEach(f => {
    let p = path.join(pagesDir, f);
    if (!fs.existsSync(p)) return;
    let content = fs.readFileSync(p, 'utf8');
    if (content.includes('<AidenBadgeFooter />')) return;

    content = ensureImport(content, '../components/layout/AidenBadgeFooter');

    // insert before the final </div> that closes the return (
    const lastDiv = content.lastIndexOf('</div');
    if (lastDiv !== -1) {
        content = content.substring(0, lastDiv) + '\n            <AidenBadgeFooter />\n        ' + content.substring(lastDiv);
        fs.writeFileSync(p, content);
        console.log('Fixed', f);
    }
});

[...compPages].forEach(f => {
    let p = path.join(compDir, f);
    if (!fs.existsSync(p)) return;
    let content = fs.readFileSync(p, 'utf8');
    if (content.includes('<AidenBadgeFooter />')) return;

    content = ensureImport(content, '../components/layout/AidenBadgeFooter'); // wait this is from components
    // wait relative from components/PaymentView is ./layout/AidenBadgeFooter
    content = content.replace("from '../components/layout/AidenBadgeFooter'", "from './layout/AidenBadgeFooter'");

    const lastDiv = content.lastIndexOf('</div');
    if (lastDiv !== -1) {
        content = content.substring(0, lastDiv) + '\n            <AidenBadgeFooter />\n        ' + content.substring(lastDiv);
        fs.writeFileSync(p, content);
        console.log('Fixed', f);
    }
});
