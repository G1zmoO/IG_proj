import PagePlaceholder from '../components/PagePlaceholder/PagePlaceholder';

// Заглушка: страница появится на этапе 15
export default function NotFound() {
  return <PagePlaceholder title="Page not found" stage={15} />;
}
