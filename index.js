async function getProducts() {
  try {
    var promise = await fetch("https://fakestoreapi.com/products");

    promise
      .then(async (response) => {
        var res = await response.json();
        return res;
      })
      .then((products) => {
        products.map((product) => {
            console.log(product);
            
          console.log(product.title);
          console.log(product.price);
          console.log(product.categories);
        });
      });
  } catch (err) {
    console.log("Data not available", err);
  }
}

getProducts();
