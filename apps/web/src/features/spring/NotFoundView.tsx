import { useLocation, useNavigate } from '@tanstack/react-router';
import { Button } from '../../ui/Button';
import { EmptyNote } from '../../components/EmptyNote';

/** Shown in the Spring window for a path it has no page for. */
export function NotFoundView() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();

  return (
    <EmptyNote
      title="Page not found"
      action={
        <Button primary onClick={() => void navigate({ to: '/' })}>
          Go to Dashboard
        </Button>
      }
    >
      Spring cannot find <b>{pathname}</b>. Check the address, or start again
      from the dashboard.
    </EmptyNote>
  );
}
