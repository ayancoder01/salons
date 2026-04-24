const fs = require('fs');
const path = require('path');

const rootDir = __dirname;
const templateDir = path.join(rootDir, 'alus01');
const salons = JSON.parse(fs.readFileSync(path.join(rootDir, 'salons.json'), 'utf-8'));

const templateHtml = fs.readFileSync(path.join(templateDir, 'index.html'), 'utf-8');
const templateCss = fs.readFileSync(path.join(templateDir, 'style.css'), 'utf-8');
const templateJs = fs.readFileSync(path.join(templateDir, 'script.js'), 'utf-8');

salons.forEach((salon) => {
    // Skip alus01 as it's the template source
    if (salon.id === 'alus01') return;

    const salonPath = path.join(rootDir, salon.id);
    const mdFile = path.join(rootDir, salon.mdPath);
    const mdContent = fs.existsSync(mdFile) ? fs.readFileSync(mdFile, 'utf-8') : '';

    // Extract dynamic data from MD
    const extractSection = (tag) => {
        const regex = new RegExp(`# ${tag}\\s+([\\s\\S]*?)(?=\\n#|$)`, 'i');
        const match = mdContent.match(regex);
        return match ? match[1].trim() : '';
    };

    const name = salon.name;
    const phone = extractSection('contact').split('\n')[0] || '063642 17307';
    const phoneRaw = phone.replace(/\D/g, '');
    const location = extractSection('location').split('\n')[0] || 'HSR Layout, Bengaluru';
    const rating = extractSection('review summary').split('\n')[0] || '4.6';
    const reviews = extractSection('review summary').match(/\((\d+)\)/)?.[1] || '200';
    
    // Unlimited Services Scaling
    let rawServices = extractSection('services').split('\n').filter(s => s.trim() !== '');
    if (rawServices.length === 0) rawServices = ['Premium Haircut', 'Luxury Skin Care', 'Beard & Grooming', 'Scalp Treatments', 'Nail Artistry', 'Wellness Spa'];
    
    const servicesHtml = rawServices.map((service, i) => `
        <div class="service-card" data-reveal style="transition-delay: ${(i % 4) * 0.1}s">
            <h3>${service.trim()}</h3>
            <p>Experience the highest standard of ${service.trim().toLowerCase()} with our expert stylists.</p>
        </div>
    `).join('');

    // Responsive Gallery Handling (All Images)
    const imgFolder = salon.imageRoot.split('/').pop();
    const galleryHtml = salon.images.map(img => `
        <div class="gallery-item"><img src="${imgFolder}/${encodeURIComponent(img)}" alt="Gallery"></div>
    `).join('');

    // Key Visuals
    const heroImg = salon.images[0] ? `${imgFolder}/${encodeURIComponent(salon.images[0])}` : `asset/unnamed (3).jpg`;
    const about1 = salon.images[1] ? `${imgFolder}/${encodeURIComponent(salon.images[1])}` : heroImg;
    const about2 = salon.images[2] ? `${imgFolder}/${encodeURIComponent(salon.images[2])}` : heroImg;

    // Extract About text
    const aboutTextMatch = mdContent.split('\n').slice(1).find(l => l.trim() !== '' && !l.startsWith('#'));
    const aboutText = aboutTextMatch ? aboutTextMatch.substring(0, 300) : `Welcome to ${name}, where sophistication meets personal care. Experience the finest beauty treatments in the heart of our sanctuary.`;

    // UNIQUE THEMES & LAYOUTS
    const themes = [
        { name: 'Midnight Gold', bg: '#0a0a0a', accent: '#d4af37', text: '#fffffe', secondary: '#111111' },
        { name: 'Snow Minimal', bg: '#ffffff', accent: '#c5a059', text: '#1a1a1a', secondary: '#fdfdfd' },
        { name: 'Royal Copper', bg: '#0a1a1b', accent: '#b87333', text: '#f5f5f5', secondary: '#0f2a2c' },
        { name: 'Classic Cream', bg: '#f4ece1', accent: '#2c2c2c', text: '#1b1b1b', secondary: '#ede3d4' }
    ];
    
    const salonIndex = salons.findIndex(s => s.id === salon.id);
    const theme = themes[salonIndex % themes.length];
    const layoutType = salonIndex % 3; // 0: Original, 1: Hero-Stack, 2: Minimalist

    // Replace in HTML
    let finalHtml = templateHtml
        .replace(/Alora Luxury Unisex Salon \| Exquisite Beauty in HSR Layout/g, `${name} | Premium Beauty & Wellness`)
        .replace(/ALORA/g, name.split(' ')[0].toUpperCase())
        .replace(/063642 17307/g, phone)
        .replace(/06364217307/g, phoneRaw)
        .replace(/HSR Layout, Bengaluru/g, location)
        .replace(/Where Luxury <span>Meets Artistry<\/span>/g, `Masterful <span>${name.split(' ')[0]} Artistry<\/span>`)
        .replace(/Welcome to Alora Luxury Unisex Salon.*/g, aboutText)
        .replace(/The Alora Story/g, `Our Story`)
        .replace(/A Sanctuary of Elegance/g, `The Essence of ${name.split(' ')[0]}`)
        .replace(/4.6 RATING \| 211 REVIEWS/g, `${rating} RATING | ${reviews} REVIEWS`)
        .replace(/No 86, 2nd Floor, Radhakrishnan Grand,[\s\S]*?Bengaluru, KA 560102/g, location)
        .replace(/© 2026 Alora Luxury Unisex Salon/g, `© 2026 ${name}`)
        .replace(/hsr@alorasalon.com/g, `care@${salon.id}.com`)
        .replace(/<div class="services-grid">[\s\S]*?<\/div>/, `<div class="services-grid">${servicesHtml}</div>`)
        .replace(/<div class="gallery-collage" data-reveal>[\s\S]*?<\/div>/, `<div class="gallery-collage" data-reveal>${galleryHtml}</div>`)
        .replace(/src="asset\//g, `src="${imgFolder}/`)
        .replace(/url\(['"]?asset\/unnamed \(3\)\.jpg['"]?\)/g, `url('${heroImg}')`)
        .replace(/src="asset\/unnamed\.jpg"/g, `src="${about1}"`)
        .replace(/src="asset\/unnamed \(6\)\.jpg"/g, `src="${about2}"`);

    // Injected Layout Overrides
    if (layoutType === 1) { 
        finalHtml = finalHtml.replace(/class="about-wrap"/, 'class="about-wrap" style="flex-direction: column-reverse; text-align: center; gap: 40px;"');
        finalHtml = finalHtml.replace(/class="about-images"/, 'class="about-images" style="width: 100%; height: 400px; display: flex; gap: 15px;"');
    } else if (layoutType === 2) { 
        finalHtml = finalHtml.replace(/class="hero-content" data-reveal>/, 'class="hero-content" data-reveal style="margin: 0 auto; text-align: center;">');
    }

    // Custom CSS vars
    const isLight = theme.bg === '#ffffff' || theme.bg === '#f4ece1';
    const customCss = `
:root {
    --primary-bg: ${theme.bg};
    --secondary-bg: ${theme.secondary};
    --accent-gold: ${theme.accent};
    --text-white: ${theme.text};
    --text-muted: ${isLight ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.7)'};
    --glass-bg: ${isLight ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)'};
    --glass-border: ${isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.08)'};
}
${isLight ? 'body { color: #1a1a1a; } .top-bar, footer, .testimonial-box { background: ${theme.secondary}; } .service-card { background: #fff; } header { background: rgba(255,255,255,0.8); } .logo { color: #000; } .nav-links a { color: #333; } p { color: #555 !important; }' : ''}
${theme.name === 'Classic Cream' ? 'body { font-family: "Playfair Display", serif; }' : ''}
    `;

    // Write Files
    fs.writeFileSync(path.join(salonPath, 'index.html'), finalHtml);
    fs.writeFileSync(path.join(salonPath, 'style.css'), customCss + "\n\n" + templateCss.replace(/url\(['"]?asset\/unnamed \(3\)\.jpg['"]?\)/g, `url('${heroImg}')`));
    fs.writeFileSync(path.join(salonPath, 'script.js'), templateJs);

    console.log(`Generated standalone site for ${salon.id} with ${theme.name} theme.`);
});

console.log('Finished generating unique standalone sites for all salons.');
