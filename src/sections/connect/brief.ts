export type Brief = {
  services: string[];
  email: string;
  organisation: string;
  description: string;
};

export function formatBrief(data: Brief) {
  return [
    "Project enquiry — " + (data.services.join(", ") || "General"),
    data.organisation.trim() && "Organisation: " + data.organisation.trim(),
    "Contact: " + data.email.trim(),
    "\n" + data.description.trim(),
  ]
    .filter(Boolean)
    .join("\n");
}
export function mailLink(address: string, body: string) {
  return (
    "mailto:" +
    address +
    "?subject=" +
    encodeURIComponent("Project enquiry") +
    "&body=" +
    encodeURIComponent(body)
  );
}
