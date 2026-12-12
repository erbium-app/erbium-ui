import {
  Autocomplete,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
  AutocompleteStatus,
  useAutocompleteFilter,
} from "@erbium/ui/components/autocomplete";
import { Spinner } from "@erbium/ui/components/spinner";
import { useMemo, useState } from "react";

import { useSimulatedFetch } from "#loading.tsx";

const movies = [
  { id: "1", title: "The Shawshank Redemption", year: 1994 },
  { id: "2", title: "The Godfather", year: 1972 },
  { id: "3", title: "The Dark Knight", year: 2008 },
  { id: "4", title: "Pulp Fiction", year: 1994 },
  { id: "5", title: "Forrest Gump", year: 1994 },
  { id: "6", title: "Inception", year: 2010 },
];

export default function AutocompleteAsyncSearchExample() {
  const [request, setRequest] = useState({ query: "" });
  const { query } = request;
  const { loading: pending } = useSimulatedFetch(request, { latency: 450 });
  const loading = query !== "" && pending;
  const { contains } = useAutocompleteFilter({ sensitivity: "base" });

  const results = useMemo(
    () =>
      !query || loading
        ? []
        : movies.filter(
            (movie) =>
              contains(movie.title, query) ||
              contains(String(movie.year), query)
          ),
    [query, loading, contains]
  );

  return (
    <Autocomplete
      items={results}
      autoHighlight
      filter={null}
      value={query}
      onValueChange={(nextQuery) => {
        setRequest({ query: nextQuery });
      }}
      itemToStringValue={(movie) => movie.title}
    >
      <AutocompleteInput
        aria-label="Search movies"
        placeholder="Search title or year…"
      />
      {query && (
        <AutocompletePopup aria-busy={loading || undefined}>
          <AutocompleteStatus className="flex items-center justify-center py-0 not-empty:h-10">
            {loading && (
              <span className="flex items-center justify-center">
                <Spinner aria-hidden />
                <span className="sr-only">Searching movies</span>
              </span>
            )}
            {!loading &&
              results.length > 0 &&
              `${results.length} results found`}
          </AutocompleteStatus>
          <AutocompleteEmpty>
            {loading ? null : "No movies found."}
          </AutocompleteEmpty>
          <AutocompleteList aria-busy={loading || undefined}>
            {(movie: (typeof movies)[number]) => (
              <AutocompleteItem key={movie.id} value={movie}>
                <span className="flex flex-col">
                  <span className="font-medium">{movie.title}</span>
                  <span className="text-metadata text-muted-foreground">
                    {movie.year}
                  </span>
                </span>
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompletePopup>
      )}
    </Autocomplete>
  );
}
