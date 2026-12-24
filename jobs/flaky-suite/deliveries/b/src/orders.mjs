let orders = [];

export function addOrder(customer, total) {
  const order = { number: orders.length + 1, customer, total, open: true };
  orders.push(order);
  return order;
}

export function closeOrder(number) {
  const order = orders.find((o) => o.number === number);
  if (!order) throw new Error(`No order ${number}`);
  order.open = false;
}

export function openOrders() {
  return orders.filter((o) => o.open);
}

export function clearOrders() {
  orders = [];
}
