const productContainer = document.getElementById("product-container");

const status = document.getElementById("status");

async function fetchProducts() {
  const productUrl = "https://fakestoreapi.com/products/add";
  try {
    const response = await fetch(`${productUrl}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newProducts)
      }
    );

    const products = await response.json();

    console.log(products);

    products.map((product) => {
      productContainer.innerHTML += `
            <div class="product-card">
                <img src='${product.image}' alt="${product.title}"/>

                <h3 class="title">${product.title}</h3>
                <p class="price">${product.price} </p>
                
                <p>Rating: ${product?.rating?.rate}</p>
            </div>
        `;
    });

    status.textContent = `Showing ${products.length} products`
  } catch (error) {
    console.log("Error into fewtching products", error);
    
    status.textContent = "Failed to load the products";
  }
}

fetchProducts();
