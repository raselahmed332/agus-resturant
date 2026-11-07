import { Badge } from '../../components/ui/badge'

export function BranchBadge() {
  return (
    <Badge variant="primary" className="gap-1">
      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
      AGUS Restaurant
    </Badge>
  )
}
