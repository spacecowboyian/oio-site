const navEnd = '</div></div></nav>';

export function addPitwareNavLink(html: string): string {
  const firstNavEnd = html.indexOf(navEnd);

  if (firstNavEnd === -1 || html.indexOf(navEnd, firstNavEnd + navEnd.length) !== -1) {
    throw new Error('Could not add the Pitware link to the legacy site navigation.');
  }

  return html.replace(navEnd, `<a href="/pitware/">Pitware</a>${navEnd}`);
}
