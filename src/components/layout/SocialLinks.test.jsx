import { render } from '@testing-library/react';
import SocialLinks from './SocialLinks';

test.each([
  [undefined, 'zanvrox', '1459584787243146'],
  ['erp', 'zanvroxerp', '1454961124372435'],
  ['workforce', 'zanvroxworkforce', '1637512099438081'],
  ['gloryleap', 'gloryleap', '1508702612326722'],
  ['vyralzo', 'vyralzo', '1563134383541185'],
])('links only the matching public accounts on %s', (product, handle, id) => {
  const { getAllByRole } = render(<SocialLinks product={product} />);
  const links = getAllByRole('link');
  expect(links.map(a => a.href)).toEqual([
    'https://www.instagram.com/' + handle + '/',
    'https://www.facebook.com/profile.php?id=' + id,
  ]);
  for (const link of links) {
    expect(link).toHaveAccessibleName();
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});
