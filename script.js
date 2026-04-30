const products = [
    { id: 'ca', name: 'Cache Allumage ', price: 25.00 },
    { id: 'cp', name: 'Cache Pignon ', price: 15.00 },
    { id: 'br', name: 'Bouchon Réservoir', price: 10.00 },
    { id: 'rf', name: 'Récupérateur Fluide', price: 15.00 },
    { id: 'ep', name: 'Embout Poignée', price: 5.00 },
    { id: 'c2', name: 'cache allumage 2 pièces', price: 30.00 },
    { id: 'devis', name: 'PIÈCE PERSO / DEVIS', price: 0 }
];

let cart = JSON.parse(localStorage.getItem('mecaCart')) || [];
let allOrders = JSON.parse(localStorage.getItem('mecaOrders')) || [];
let productImages = JSON.parse(localStorage.getItem('mecaImages')) || {};
let allReviews = JSON.parse(localStorage.getItem('mecaReviews')) || {};
let currentProduct = null;
let isAdminMode = false;

window.onload = () => { 
    // Animation de sortie du splash screen
    setTimeout(() => {
        document.getElementById('splash-screen').classList.add('fade-out');
    }, 2000);

    renderHome(); 
    loadProfile(); 
    updateCartCount(); 
};

function renderHome() {
    document.getElementById('product-grid').innerHTML = products.map(p => `
        <div class="product-card" onclick="openProduct('${p.id}')">
            <h3>${p.name}</h3>
            <p>${p.id === 'devis' ? 'SUR DEVIS' : p.price.toFixed(2) + '€'}</p>
        </div>
    `).join('');
}

function openProduct(id) {
    if(!localStorage.getItem('mecaProfile')) {
        alert("Complète ton profil d'abord !");
        switchTab('account'); return;
    }
    currentProduct = products.find(p => p.id === id);
    switchTab('product-detail');
}

function switchTab(id) {
    document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    
    if(id === 'product-detail') {
        const isDevis = currentProduct.id === 'devis';
        document.getElementById('normal-fields').classList.toggle('hidden', isDevis);
        document.getElementById('devis-fields').classList.toggle('hidden', !isDevis);
        document.getElementById('price-area').classList.toggle('hidden', isDevis);
        document.getElementById('pilot-options').classList.toggle('hidden', currentProduct.id === 'br');
        document.getElementById('config-title').innerText = currentProduct.name;
        updateLivePrice();
        renderGallery();
        renderReviews();
    }
    if(id === 'cart') renderCart();
    if(id === 'admin-panel') renderAdminOrders();
}

function renderGallery() {
    const g = document.getElementById('gallery-grid');
    const ims = productImages[currentProduct.id] || [];
    let html = isAdminMode ? `<div class="add-photo-card" onclick="document.getElementById('fileInput').click()">+ AJOUTER PHOTO PRO</div>` : "";
    ims.forEach((img, idx) => {
        html += `
            <div class="gallery-item-wrapper">
                <img src="${img}" class="gallery-item">
                ${isAdminMode ? `<button class="delete-pro-btn" onclick="deleteProPhoto(${idx})">X</button>` : ""}
            </div>
        `;
    });
    g.innerHTML = html || "<p style='color:gray; grid-column:1/-1; text-align:center;'>Bientôt des photos pro...</p>";
}

function handleImageUpload(e) {
    const f = e.target.files[0];
    const r = new FileReader();
    r.onload = (ev) => {
        if(!productImages[currentProduct.id]) productImages[currentProduct.id] = [];
        productImages[currentProduct.id].unshift(ev.target.result);
        localStorage.setItem('mecaImages', JSON.stringify(productImages));
        renderGallery();
    };
    r.readAsDataURL(f);
}

function deleteProPhoto(idx) {
    if(confirm("Supprimer cette photo ?")) {
        productImages[currentProduct.id].splice(idx, 1);
        localStorage.setItem('mecaImages', JSON.stringify(productImages));
        renderGallery();
    }
}

function accessAdmin() {
    if(prompt("Code Entreprise :") === "Raphael2010.") {
        isAdminMode = true;
        switchTab('admin-panel');
        alert("MODE ENTREPRISE ACTIVÉ");
    }
}

function updateLivePrice() {
    if(!currentProduct || currentProduct.id === 'devis') return;
    let extra = 0;
    const fin = document.getElementById('opt-texture');
    extra += parseFloat(fin.options[fin.selectedIndex].dataset.extra);
    if(currentProduct.id !== 'br') {
        if(document.getElementById('opt-number').value) extra += 1.0;
        if(document.getElementById('opt-name').value) extra += 1.5;
    }
    document.getElementById('config-total').innerText = (currentProduct.price + extra).toFixed(2);
}

function confirmAddToCart() {
    const motor = document.querySelector('input[name="motor"]:checked');
    const color = document.getElementById('opt-color').value;
    if(!motor || !color) return alert("Remplis le moteur et la couleur !");
    let details = `Moteur: ${motor.value}, Couleur: ${color}, Finition: ${document.getElementById('opt-texture').value}`;
    if(currentProduct.id !== 'br') details += `, N°: ${document.getElementById('opt-number').value}, Nom: ${document.getElementById('opt-name').value}`;
    addToCart({ name: currentProduct.name, price: parseFloat(document.getElementById('config-total').innerText), details });
}

function confirmAddDevisToCart() {
    const desc = document.getElementById('opt-project-desc').value;
    if(desc.length < 5) return alert("Détaille ton projet !");
    addToCart({ name: "PROJET DEVIS", price: 0, details: `DESCRIPTION : ${desc}` });
}

function addToCart(item) {
    cart.push(item);
    localStorage.setItem('mecaCart', JSON.stringify(cart));
    updateCartCount();
    switchTab('hero');
}

function submitReview() {
    const text = document.getElementById('rev-text').value;
    if(!text) return alert("Écris ton avis !");
    const p = JSON.parse(localStorage.getItem('mecaProfile'));
    const photoInput = document.getElementById('rev-file');

    const saveRev = (img = null) => {
        if(!allReviews[currentProduct.id]) allReviews[currentProduct.id] = [];
        allReviews[currentProduct.id].unshift({ author: p.userFirstName, rating: document.getElementById('rev-rating').value, text, image: img });
        localStorage.setItem('mecaReviews', JSON.stringify(allReviews));
        document.getElementById('rev-text').value = "";
        renderReviews();
    };

    if(photoInput.files[0]) {
        const r = new FileReader(); r.onload = (e) => saveRev(e.target.result); r.readAsDataURL(photoInput.files[0]);
    } else saveRev();
}

function renderReviews() {
    const revs = allReviews[currentProduct.id] || [];
    document.getElementById('reviews-list').innerHTML = revs.length ? revs.map(r => `
        <div class="review-item">
            <div class="rev-header"><span>👤 ${r.author}</span><span>${"⭐".repeat(r.rating)}</span></div>
            <p style="color:#ccc; font-family:sans-serif;">${r.text}</p>
            ${r.image ? `<img src="${r.image}" class="rev-img" style="width:100px; border-radius:4px; margin-top:5px;">` : ""}
        </div>
    `).join('') : "<p style='color:gray'>Pas encore d'avis.</p>";
}

// --- MODIFICATION ICI : AFFICHAGE ADMIN COMPLET ---
function renderAdminOrders() {
    document.getElementById('admin-orders-list').innerHTML = allOrders.map(o => `
        <div class="order-block" style="background:#000; padding:15px; border-left:4px solid var(--or); margin-bottom:15px;">
            <div style="color:var(--or); font-weight:bold; margin-bottom:5px;">📅 ${o.date}</div>
            <div style="margin-bottom:10px; border-bottom:1px solid #222; padding-bottom:5px;">
                <b>CLIENT :</b> ${o.customer.userFirstName} ${o.customer.userName.toUpperCase()}<br>
                <b>EMAIL :</b> <span style="color:#00aaff">${o.customer.userEmail}</span><br>
                <b>ADRESSE :</b> ${o.customer.userAddr}<br>
                <b>VILLE :</b> ${o.customer.userCity}
            </div>
            <div style="font-size:0.9em;">
                ${o.items.map(i => `• <b>${i.name}</b> (${i.details}) - ${i.price.toFixed(2)}€`).join('<br>')}
            </div>
            <div style="margin-top:10px; text-align:right; font-size:1.2em; color:var(--rouge);">
                TOTAL : ${o.total}€
            </div>
        </div>
    `).reverse().join('') || "<p style='color:gray'>Aucune commande pour le moment.</p>";
}

async function processOrder() {
    const p = JSON.parse(localStorage.getItem('mecaProfile'));
    if(cart.length === 0) return alert("Le panier est vide !");
    
    const total = document.getElementById('totalDisplay').innerText;
    const date = new Date().toLocaleString();
    
    // 1. Préparation du message propre pour ton téléphone
    const itemsList = cart.map(i => `• ${i.name} (${i.price.toFixed(2)}€)`).join('\n');
    
    const message = `🛠 **NOUVELLE COMMANDE MECAPRINT**\n\n` +
                    `👤 **Client :** ${p.userFirstName} ${p.userName.toUpperCase()}\n` +
                    `📍 **Ville :** ${p.userCity}\n` +
                    `📧 **Email :** ${p.userEmail}\n\n` +
                    `📦 **Contenu :**\n${itemsList}\n\n` +
                    `💰 **TOTAL : ${total}€**\n` +
                    `📅 ${date}`;

    // 2. Configuration Telegram
    const botToken = "8194901472:AAECBa5vJNqwdH30ep1Q3IPeshmQ8a5WVyA"; // Colle ton Token ici
    const chatId = "6054577370";   // Colle ton Chat ID ici

    // 3. Envoi de la notification
    try {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: message,
                parse_mode: "Markdown"
            })
        });
    } catch (error) {
        console.error("Erreur Telegram :", error);
    }

    // 4. Logique habituelle de ton site
    allOrders.push({ id: Date.now(), customer: p, items: [...cart], total: total, date: date });
    localStorage.setItem('mecaOrders', JSON.stringify(allOrders));
    cart = []; 
    localStorage.removeItem('mecaCart'); 
    updateCartCount(); 
    switchTab('hero');
    alert("🚀 Commande validée et envoyée !");
}

function saveData() {
    const p = { 
        userFirstName: document.getElementById('userFirstName').value, 
        userName: document.getElementById('userName').value, 
        userEmail: document.getElementById('userEmail').value, 
        userAddr: document.getElementById('userAddr').value, 
        userCity: document.getElementById('userCity').value 
    };
    if(!p.userFirstName || !p.userEmail || !p.userAddr) return alert("Merci de remplir au moins le Prénom, l'Email et l'Adresse !");
    localStorage.setItem('mecaProfile', JSON.stringify(p));
    loadProfile(); 
    switchTab('hero');
}

function loadProfile() { const p = JSON.parse(localStorage.getItem('mecaProfile')); if(p) { document.getElementById('nav-acc-btn').innerText = p.userFirstName; } }
function updateCartCount() { document.getElementById('count').innerText = cart.length; }
function renderCart() { let total = 0; document.getElementById('cartTable').innerHTML = cart.map(item => { total += item.price; return `<tr><td style="padding:10px">${item.name}<br><small style="color:gray">${item.details}</small></td><td style="text-align:right">${item.price.toFixed(2)}€</td></tr>`; }).join(''); document.getElementById('totalDisplay').innerText = total.toFixed(2); }
function clearAdminData() { if(confirm("Supprimer l'historique des commandes ?")) { allOrders = []; localStorage.removeItem('mecaOrders'); renderAdminOrders(); } }

/** 
 * INTEGRATION PAYPAL MECAPRINT
 */
function initPayPal() {
    // On vérifie si PayPal est bien chargé
    if (!window.paypal) {
        console.error("Le SDK PayPal n'est pas chargé.");
        return;
    }

    paypal.Buttons({
        // 1. Création de la commande
        createOrder: function(data, actions) {
            // Récupère le prix total affiché dans le HTML
            const total = document.getElementById('totalDisplay').innerText;
            const amount = parseFloat(total).toFixed(2);

            if (amount <= 0) {
                alert("Ton panier est vide, pilote !");
                return actions.reject();
            }

            return actions.order.create({
                purchase_units: [{
                    description: "Commande MECAPRINT Custom",
                    amount: {
                        currency_code: 'EUR',
                        value: amount
                    }
                }]
            });
        },

        // 2. Validation du paiement
        onApprove: function(data, actions) {
            return actions.order.capture().then(function(details) {
                // Message de succès
                alert('Paiement réussi ! Merci ' + details.payer.name.given_name);
                
                // On déclenche ta fonction de commande habituelle pour enregistrer en admin
                if (typeof processOrder === "function") {
                    processOrder();
                }

                // Retour à l'accueil
                switchTab('hero');
            });
        },

        // 3. Gestion des erreurs
        onError: function(err) {
            console.error("Erreur PayPal :", err);
            alert("Un problème est survenu lors du paiement. Réessaie.");
        },

        // Style du bouton (optionnel)
        style: {
            layout: 'vertical',
            color:  'gold',
            shape:  'rect',
            label:  'paypal'
        }
    }).render('#paypal-button-container');
}

// Lancement automatique au chargement
window.addEventListener('DOMContentLoaded', initPayPal);