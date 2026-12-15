function getMarks() {
  return new Promise((resolve) => {
    setTimeout(() => {
      console.log("Marks Received!");
      resolve(450);
    }, 1000);
  });
}

function calculatePercentage(marks) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const percentage = (marks / 500) * 100;
      resolve(percentage);
    }, 1000);
  });
}

function getResults(percentage) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const result = percentage >= 40 ? "Pass" : "Failed";
      resolve(result);
    }, 1000);
  });
}

getMarks()
  .then((marks) => {
    console.log("Marks are: ", marks);
    return calculatePercentage(marks);
  })
  .then((percentage) => {
    console.log("Percentage is: ", percentage);
    return getResults(percentage);
  })
  .then((result) => {
    console.log("Result is: ", result);
  })
  .catch((err) => {
    console.log("Error is: ", err);
  });
