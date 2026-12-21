async function getProducts() {
  try {
    var promise = await fetch("https://fakestoreapi.com/products");

    var products = await promise.json();

    products.map((product) => {
      console.log(product);
      console.log("============");

      console.log(product.title);
      console.log(product.price);
      console.log(product.category);
      console.log("============");

    });
  } catch (err) {
    console.log("Data not available", err);
  }
}

getProducts();
