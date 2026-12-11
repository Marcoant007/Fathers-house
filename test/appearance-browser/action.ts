export async function updateSiteSettings(_intent: unknown, _prev: unknown, form: FormData) {
  document.documentElement.dataset.appliedHome = String(form.get("homeAppearance"));
  document.documentElement.dataset.appliedAbout = String(form.get("aboutAppearance"));
  document.documentElement.dataset.appliedAddress = String(form.get("address"));
  return undefined;
}
