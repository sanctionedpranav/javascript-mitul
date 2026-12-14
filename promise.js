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
      var successfulPayment = false;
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

createOrder()
  .then((orderId) => {
    return processPayment(orderId);
  })
  .then((paymentId) => {
    return inventoryUpdate(paymentId);
  })
  .then((inventoryStatus) => {
    return sendConfirmation(inventoryStatus);
  })
  .then((finalMessage) => {
    console.log(finalMessage);
  })
  .catch((err) => {
    console.log(err);
  });
