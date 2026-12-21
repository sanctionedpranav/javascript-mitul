function createOrder() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      console.log("Order Created");
      resolve("ORDER101");
    }, 1000);
  });
}

function processPayment(orderId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      var successfulPayment = true;
      if (successfulPayment) {
        console.log("Payment processed Your order Id is: ", orderId);
        resolve("PAY501");
      } else {
        reject("Payment failed.");
      }
    }, 1000);
  });
}

function inventoryUpdate(paymentId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      console.log("Inventory Updated", paymentId);
      resolve("Inventory Updated");
    }, 1000);
  });
}

function sendConfirmation(status) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      console.log("Order Confirmed");
      resolve("order successful");
    }, 1000);
  });
}

async function placeOrder() {
  const orderId = await createOrder();
  const paymentId = await processPayment(orderId);
  const inventoryStatus = await inventoryUpdate(paymentId);
  const finalMessage = await sendConfirmation(inventoryStatus);

  console.log((finalMessage));
}

placeOrder();







var response = [];

var items = response;