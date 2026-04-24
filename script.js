document.addEventListener('DOMContentLoaded', () => {
    const salonGrid = document.getElementById('salonGrid');
    const salonDetail = document.getElementById('salonDetail');
    const searchInput = document.getElementById('salonSearch');
    const searchBtn = document.getElementById('searchBtn');

    let allSalons = [];

    // Simple Markdown Parser
    function parseMarkdown(text) {
        if (!text) return '';
        return text
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
            .replace(/\*(.*)\*/gim, '<em>$1</em>')
            .replace(/\n$/gim, '<br />')
            .split('\n').map(line => {
                if (!line.startsWith('<')) {
                    return `<p>${line}</p>`;
                }
                return line;
            }).join('');
    }

    // Load Salons
    async function loadSalons() {
        try {
            const response = await fetch('salons.json');
            allSalons = await response.json();
            
            if (salonGrid) {
                renderSalons(allSalons);
            }
            
            if (salonDetail) {
                loadSalonDetail();
            }
        } catch (error) {
            console.error('Error loading salons:', error);
            if (salonGrid) salonGrid.innerHTML = '<p>Error loading salons. Please try again later.</p>';
        }
    }

    // Render Grid
    function renderSalons(salons) {
        salonGrid.innerHTML = '';
        if (salons.length === 0) {
            salonGrid.innerHTML = '<p class="loader">No salons found matching your search.</p>';
            return;
        }

        salons.forEach((salon, index) => {
            const firstImage = salon.images.length > 0 
                ? `${salon.imageRoot}/${encodeURIComponent(salon.images[0])}` 
                : 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&q=80&w=600';
            
            const card = document.createElement('div');
            card.className = 'salon-card';
            card.style.animationDelay = `${index * 0.1}s`;
            
            const domain = `www.${salon.id}.com`;
            
            card.innerHTML = `
                <div class="card-img">
                    <img src="${firstImage}" alt="${salon.name}" loading="lazy">
                </div>
                <div class="card-content">
                    <div class="salon-domain">${domain}</div>
                    <h3>${salon.name}</h3>
                    <p>${salon.preview}</p>
                    <a href="${salon.id}/index.html" class="view-btn">View Demo</a>
                </div>
            `;
            card.onclick = (e) => {
                if (e.target.tagName !== 'A') {
                    window.location.href = `${salon.id}/index.html`;
                }
            };
            salonGrid.appendChild(card);
        });
    }

    // Search Logic
    if (searchInput) {
        const handleSearch = () => {
            const query = searchInput.value.toLowerCase();
            const filtered = allSalons.filter(s => 
                s.name.toLowerCase().includes(query) || 
                s.preview.toLowerCase().includes(query)
            );
            renderSalons(filtered);
        };

        searchInput.addEventListener('input', handleSearch);
        searchBtn?.addEventListener('click', handleSearch);
    }

    // Detail Page Logic
    async function loadSalonDetail() {
        const urlParams = new URLSearchParams(window.location.search);
        const salonId = urlParams.get('id');
        
        if (!salonId) {
            salonDetail.innerHTML = '<div class="container"><p>No salon ID provided.</p></div>';
            return;
        }

        const salon = allSalons.find(s => s.id === salonId);
        if (!salon) {
            salonDetail.innerHTML = '<div class="container"><p>Salon not found.</p></div>';
            return;
        }

        document.title = `${salon.name} | SalonSuite`;
        
        // Apply unique theme and layout classes
        document.body.className = `${salon.theme || 'theme-luxury'} ${salon.layout || 'layout-split-left'} detail-page`;

        try {
            const mdResponse = await fetch(salon.mdPath);
            const mdText = await mdResponse.text();
            
            // Extract sections
            const sections = mdText.split(/^# /m);
            const salonName = sections[0].trim().replace(/^# /, '') || salon.name;
            
            const servicesSection = sections.find(s => s.toLowerCase().startsWith('services'));
            const contactSection = sections.find(s => s.toLowerCase().startsWith('contact'));
            
            const contactMatch = contactSection ? contactSection.match(/\d[\d\s-]{8,}/) : null;
            const contactNum = contactMatch ? contactMatch[0].trim() : '#';

            const firstImage = salon.images.length > 0 ? `${salon.imageRoot}/${salon.images[0]}` : '';
            const secondImage = salon.images.length > 1 ? `${salon.imageRoot}/${salon.images[1]}` : firstImage;

            // Render Hero
            let html = `
                <section class="salon-detail-hero" style="background-image: url('${firstImage}')">
                    <div class="container">
                        <h2>${salonName}</h2>
                    </div>
                </section>
                
                <section class="salon-detail-section container">
                    <div class="salon-split">
                        <div class="split-text">
                            <h3>About Us</h3>
                            <div class="details-text">
                                ${parseMarkdown(sections[0])}
                            </div>
                        </div>
                        <div class="split-img">
                            <img src="${secondImage}" alt="Salon interior">
                        </div>
                    </div>
                </section>
            `;

            // Render Services
            if (servicesSection) {
                const serviceLines = servicesSection.split('\n').slice(1).filter(l => l.trim() !== '');
                const servicesHtml = serviceLines.map(s => `
                    <div class="service-item">
                        <span>${s.trim()}</span>
                        <div class="service-dot"></div>
                    </div>
                `).join('');

                html += `
                    <section class="salon-detail-section" style="background: var(--glass-bg)">
                        <div class="container">
                            <h3>Our Services</h3>
                            <div class="services-list">
                                ${servicesHtml}
                            </div>
                        </div>
                    </section>
                `;
            }

            // Render Gallery
            const galleryHtml = salon.images.map(img => `
                <div class="gallery-item" onclick="openLightbox('${salon.imageRoot}/${img}')">
                    <img src="${salon.imageRoot}/${img}" alt="${salon.name}" loading="lazy">
                </div>
            `).join('');

            html += `
                <section class="salon-detail-section container gallery-section">
                    <h3>Visual Portfolio</h3>
                    <div class="gallery-grid">
                        ${galleryHtml}
                    </div>
                </section>
                
                <div class="floating-cta">
                    <a href="tel:${contactNum}" class="book-now-btn">Book Appointment</a>
                </div>
            `;

            salonDetail.innerHTML = html;
        } catch (error) {
            console.error('Error fetching details:', error);
            salonDetail.innerHTML = '<div class="container"><p>Error loading salon details.</p></div>';
        }
    }

    // Lightbox Logic
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const closeLightbox = document.querySelector('.close-lightbox');

    window.openLightbox = (src) => {
        if (!lightbox || !lightboxImg) return;
        lightboxImg.src = src;
        lightbox.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    };

    closeLightbox?.addEventListener('click', () => {
        lightbox.style.display = 'none';
        document.body.style.overflow = 'auto';
    });

    lightbox?.addEventListener('click', (e) => {
        if (e.target === lightbox) {
            lightbox.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    });

    loadSalons();
});
