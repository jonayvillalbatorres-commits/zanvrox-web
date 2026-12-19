import { render } from '@testing-library/react';
import SocialLinks from './SocialLinks';

test.each([
  [undefined, 'zanvrox', 'Zanvrox-technologies/61597395807000'],
  ['erp', 'zanvroxerp', 'Zanvrox-erp/61597293331408'],
  ['workforce', 'zanvroxworkforce', 'Zanvrox-workforce/61597248153533'],
  ['gloryleap', 'gloryleap', 'Gloryleap-by-zanvrox/61597129418327'],
  ['vyralzo', 'vyralzo', 'Vyralzo-by-zanvrox/61597239483620'],
])('links only the matching public accounts on %s', (product, handle, page) => {
  const { getAllByRole } = render(<SocialLinks product={product} />);
  const links = getAllByRole('link');
  expect(links.map(a => a.href)).toEqual([
    'https://www.instagram.com/' + handle + '/',
    'https://www.facebook.com/people/' + page + '/',
  ]);
  for (const link of links) {
    expect(link).toHaveAccessibleName();
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});
