import { Input } from '@/components/ui/input'
import { SearchIcon } from 'lucide-react'

interface SearchAndFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
}

export function SearchAndFilters({
  searchQuery,
  onSearchChange,
}: SearchAndFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-4">
      <div className="relative flex-1">
        <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Search organizations..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>
    </div>
  )
}
