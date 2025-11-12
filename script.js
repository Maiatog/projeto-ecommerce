    // variavel para armazenar os itens do carrinho
    let carrinho = [];

    // variaveis dos elementos que serao manipulados
    const cartModal = document.getElementById('cart-modal');
    const openCartBtn = document.getElementById('open-cart-btn');
    const closeCartBtn = document.querySelector('.close-btn');
    const cartItemsList = document.getElementById('cart-items-list');
    const cartTotalSpan = document.getElementById('cart-total');
    const cartCountSpan = document.getElementById('cart-count');
    const checkoutBtn = document.getElementById('checkout-btn');
    const qrCodeArea = document.getElementById('qr-code-area');
    const closeQrBtn = document.getElementById('close-qr-btn');
    const openContactBtn = document.getElementById('open-contact-btn');
    const contactDropdown = document.getElementById('contact-dropdown');
    const qrCodeDiv = document.getElementById('qrcode-image');
    const pixPayloadCode = document.getElementById('pix-payload-code');
    const MOCK_PIX_PAYLOAD = "00020126330014BR.GOV.BCB.PIX01111234567890152040000530398654041.005802BR5925SEU TUDOJA LTDA6008BRASILIA62070503***6304E6BF";

    //--funcao para encaminhar o contato e as duvidas

    function sendctn(event){
        event.preventDefault();
        event.target.reset(); //reseta o campo de informacoes apos o envio
        alert("Informações enviadas com sucesso! Entraremos em contato em breve.")
        contactDropdown.style.display = 'none';
    }

    //Funcao para o dropdown de contato
    openContactBtn.addEventListener('click', ()=>{
        if (contactDropdown.style.display === 'block'){
            contactDropdown.style.display = 'none';
        } else {
            cartModal.style.display = 'none';
            contactDropdown.style.display = 'block';
        }
    });

    //fecha o dropdown do contato ao clicar fora dele
    window.addEventListener('click', (e) => {
        if (!openContactBtn.contains(e.target) && !contactDropdown.contains(e.target) && contactDropdown.style.display === 'block') {
            contactDropdown.style.display = 'none';
        }
    });

    // --- funcoes do carrinho ---

    /**
     * atualiza o HTML do carrinho e o total.
     */
    function updateCartUI() {
        let total = 0;
        let totalItens = 0;
        cartItemsList.innerHTML = ''; // limpa a lista para recriar

        if (carrinho.length === 0) {
            cartItemsList.innerHTML = '<p class="text-cart" style="text-align:center; color:red; font-weight:bold;">O carrinho está vazio.</p>';
            checkoutBtn.style.display = 'none'; // esconde o botão se vazio
        } else {
            checkoutBtn.style.display = 'block'; // mostra o botão se tiver itens
            
            carrinho.forEach(item => {
                const subtotal = item.price * item.quantity;
                total += subtotal;
                totalItens += item.quantity;

                // monta o HTML para cada item do carrinho
                const itemHTML = `
                    <div class="cart-item" data-id="${item.id}">
                        <img src="${item.thumbnail}" alt="${item.title}" style="width: 50px; height: 50px; object-fit: cover; margin-right: 10px; border-radius: 4px;">
                        <span style="flex-grow: 1;">${item.title}</span>
                        <div class="item-controls">
                            <button class="btn-remove-one" data-id="${item.id}">-</button>
                            <span class="item-quantity">${item.quantity}</span>
                            <button class="btn-add-one" data-id="${item.id}">+</button>
                            <span style="min-width: 60px; text-align: right;">R$ ${(subtotal).toFixed(2)}</span>
                            <button class="btn-remove-full" data-id="${item.id}" style="color: red; margin-left: 10px;">X</button>
                        </div>
                    </div>
                `;
                cartItemsList.innerHTML += itemHTML;
            });
        }

        // atualiza o total e o contador no header
        cartTotalSpan.textContent = total.toFixed(2);
        cartCountSpan.textContent = totalItens;
        
        // adiciona os event listeners aos novos botões de controle
        setupCartControls();
    }

    /**
     * adiciona um produto ao carrinho.
     * @param {Object} product - Objeto com id, title, price.
     */
    function addItemToCart(product) {
        const existingItem = carrinho.find(item => item.id === product.id);

        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            carrinho.push({ ...product, quantity: 1 });
        }
        
        updateCartUI();
        console.log("Item adicionado. Novo carrinho:", carrinho);
    }

    /**
     * Configura os listeners para os botoes do modal (adicionar/remover)
     */
    function setupCartControls() {
        // adicionar um item
        document.querySelectorAll('.btn-add-one').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                const item = carrinho.find(i => i.id === id);
                if (item) item.quantity += 1;
                updateCartUI();
            });
        });

        // remover uma unidade do item
        document.querySelectorAll('.btn-remove-one').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                const itemIndex = carrinho.findIndex(i => i.id === id);
                
                if (itemIndex > -1) {
                    if (carrinho[itemIndex].quantity > 1) {
                        carrinho[itemIndex].quantity -= 1;
                    } else {
                        // remove o item do array se a quantidade for 1
                        carrinho.splice(itemIndex, 1);
                    }
                }
                updateCartUI();
            });
        });

        // remover item completo (botão 'X')
        document.querySelectorAll('.btn-remove-full').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                carrinho = carrinho.filter(item => item.id !== id);
                updateCartUI();
            });
        });
    }

    // --- funcoes da vitrine e api ---

    /**
     * Configura os listeners para os botoes Comprar (apos os cards serem criados).
     */
    function setupProductControls(produtos) {
        document.querySelectorAll('.btn-comprar').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                const produtoData = produtos.find(p => p.id === id);
                
                if (produtoData) {
                    // prepara o objeto do produto com as propriedades necessarias
                    const productToAdd = {
                        id: produtoData.id,
                        title: produtoData.title,
                        price: produtoData.price,
                        thumbnail: produtoData.thumbnail
                    };
                    addItemToCart(productToAdd);
                }
            });
        });
    }

    /**
     * gera os icones de estrela baseados na nota do rating
     * @param {number rating} - o valor da avaliacao
     * @returns {string} - uma string html com icone de estrela
     */
    function renderStars(rating){
        //arredonda o para o valor mais proximo
        const roundedRating = Math.round(rating * 2) / 2;
        let starsHtml = '';

        //gera estrelas completas e meias estrelas
        for (let i = 1; i <= 5; i++){
            if (roundedRating >= i) {
                //estrela cheia
                starsHtml += '<span class="bi bi-star-fill star-icon full"></span>';
            } else if (roundedRating > i - 1 && roundedRating < i) {
                //meia estrela
                starsHtml += '<span class="bi bi-star-half star-icon half"></span>';
            } else {
                //estrela vazia - utilizo a estrela cheia cinza
                starsHtml += '<span class="bi bi-star star-icon empty"></span>';
            }
        }
        //retorna as estrelas e o numero formatado
        return `${starsHtml} <span class="rating-number">(${rating.toFixed(1)})</span>`;
    }
    /**
     * REESTRUTURACAO: busca os dados da API e monta os cards.
     */
    function fetchAndRenderProducts() {
        const container = document.getElementById("produto-card");
        if (!container) return; 

        // Mensagem de carregamento inicial
        container.innerHTML = '<p style="width: 100%; text-align: center;">Carregando produtos...</p>';
        
        fetch("https://dummyjson.com/products")
            .then(res => res.json())
            .then(data => {
                const produtos = data.products;
                let allCardsHTML = '';
                const maxCards = 30;
                const totalProdutosParaExibir = Math.min(produtos.length, maxCards);

                for (let i = 0; i < totalProdutosParaExibir; i++) {
                    const produto = produtos[i];
                    
                    // Usa toFixed(2) para formatar o preço
                    const precoFormatado = produto.price ? produto.price.toFixed(2) : '0.00';
                    
                    // Monta o HTML do card.
                    allCardsHTML += `
                        <div class="card-item-individual">
                            <img src="${produto.thumbnail}" alt="${produto.title}">
                            <h2>${produto.title}</h2>
                            <p>${produto.description}</p>
                            <div class="price">Preço: R$ ${precoFormatado}</div>
                            <div class="rating-stars">${renderStars(produto.rating)}</div>
                            <button class="btn-comprar" data-id="${produto.id}" data-title="${produto.title}" data-price="${produto.price}" data-thumbnail="${produto.thumbnail}">Comprar</button>
                        </div>`;
                }
                
                container.innerHTML = allCardsHTML;
                
                // depois de criar todos os cards, configura os botoes de compra
                setupProductControls(produtos);
            })
            /* Tratamento de execoes */
            .catch(error => {
                console.error("Erro ao carregar produtos:", error);
                container.innerHTML = '<p style="width: 100%; text-align: center; color: red;">Erro ao carregar produtos da loja.</p>';
            });
    }

    // --- CONTROLES DE MODAL E CHECKOUT ---

    // Abrir Modal
    openCartBtn.addEventListener('click', () => {
        qrCodeArea.style.display = 'none'; // Esconde o QR code ao abrir
        if (qrCodeDiv) qrCodeDiv.innerHTML = '';
        cartModal.style.display = 'block';
    });

    // Fechar Modal
    closeCartBtn.addEventListener('click', () => {
        cartModal.style.display = 'none';
    });

    // Fechar Modal ao clicar fora
    window.addEventListener('click', (e) => {
        if (e.target === cartModal) {
            cartModal.style.display = 'none';
        }
    });
    //Fechar qr code
    closeQrBtn.addEventListener('click',()=>{
        qrCodeArea.style.display = 'none';
        if (qrCodeDiv) qrCodeDiv.innerHTML = '';
    })
    // Finalizar Compra (Gera QR Code Simulado)
    checkoutBtn.addEventListener('click', () => {
        if (carrinho.length === 0) {
            alert("Seu carrinho está vazio!");
            return;
        }
        // Limpa o QR Code
        qrCodeDiv.innerHTML = '';

        //define o codigo de pagamento
        const pixCode = MOCK_PIX_PAYLOAD.replace('1.00', cartTotalSpan.textContent);
        pixPayloadCode.textContent = pixCode;

        //gera a imagem do qr code
        new QRCode(qrCodeDiv, {
            text: pixCode,
            width: 180,
            height: 180,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
        
        //mostra a rea do qr code
        qrCodeArea.style.display = 'block';
        alert(`QR Code de pagamento gerado para R$ ${cartTotalSpan.textContent}.`);

        //Desabilita o botao de chechout para evitar cliques duplos
        checkoutBtn.disabled = true;
            
        // Limpar o carrinho após 5 segundos para simular a conclusão da compra
        setTimeout(() => {
            alert("Pagamento simulado concluído! Carrinho esvaziado.");
            carrinho = []; // Esvazia o carrinho
            qrCodeArea.style.display = 'none'; // Esconde o QR Code
            cartModal.style.display = 'none'; // Fecha o modal
            updateCartUI();
            checkoutBtn.disabled = false;
        }, 5000); 
    });
    //Funcao para o mapa e geolocalizacao utilizando o leaflet//
    function initializeMap(){
        const initialLat = -23.550520;
        const initialLng = -46.633308;
        const zoomLevel = 13;

        const map = L.map('mapid').setView([initialLat, initialLng], zoomLevel);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&&copy; OpenStreetMap contributors'}).addTo(map);

        L.marker([initialLat, initialLng]).addTo(map)
            .bindPopup('<b>TudoJá!</b><br>Aqui está o nosso ponto central.')
            .openPopup();

            setTimeout(() => {
                map.invalidateSize();
            }, 300);
    }
    // --- INICIALIZAÇÃO ---
    document.addEventListener('DOMContentLoaded', () => {
        fetchAndRenderProducts(); // Carrega os produtos da API
        updateCartUI(); // Inicializa o contador do carrinho
        if (document.getElementById('mapid')){initializeMap();
        }
    });
