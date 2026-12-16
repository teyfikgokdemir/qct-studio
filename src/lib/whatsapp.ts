const whatsappSourceLabels = {
  en: 'Website',
  sq: 'Faqja e internetit',
  mk: 'Веб-страница',
  sr: 'Veb-sajt',
  ro: 'Site web',
  bg: 'Уебсайт',
};

export function whatsappHref(lang: string, message?: string) {
  const label = whatsappSourceLabels[lang as keyof typeof whatsappSourceLabels] ?? whatsappSourceLabels.en;
  const source = `${label}: qctstudio.com`;
  const text = message ? `${source}\n\n${message}` : source;
  return `https://wa.me/905326226336?text=${encodeURIComponent(text)}`;
}
