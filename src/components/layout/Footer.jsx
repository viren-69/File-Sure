/**
 * Restrained institutional footer noting the sample dataset context.
 */
import { Container } from './Container.jsx';

export function Footer() {
  return (
    <footer className="mt-14 border-t border-slate-200 bg-white">
      <Container className="flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row">
        <p>
          <span className="font-semibold text-navy-900">FileSure</span> · Corporate
          Information Directory
        </p>
        <p>600 fictional Indian company records for evaluation.</p>
      </Container>
    </footer>
  );
}
