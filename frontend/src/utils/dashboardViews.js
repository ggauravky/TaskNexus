export const dashboardViews = Object.freeze({
  client: Object.freeze({ overview: "Overview", tasks: "My tasks", deliveries: "Deliveries", payments: "Payments" }),
  freelancer: Object.freeze({ overview: "Overview", work: "My work", available: "Find work", earnings: "Earnings", reviews: "Reviews" }),
});

export function dashboardViewSearch(search, view) {
  const params = new URLSearchParams(search);
  params.delete("action");
  if (view === "overview") params.delete("view");
  else params.set("view", view);
  const query = params.toString();
  return query ? "?" + query : "";
}
