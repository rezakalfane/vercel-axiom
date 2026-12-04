import {
  FACET_FIELDS,
  getValues,
  type SearchParams,
} from "@/lib/search-params";

export default async function SearchForm({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const query =
    typeof params.q === "string"
      ? params.q
      : "";

  const maxPrice =
    typeof params.maxPrice === "string"
      ? params.maxPrice
      : "";

  const inStock = params.inStock === "true";

  return (
    <form action="/" method="get" className="search-form">
      <input
        name="q"
        defaultValue={query}
        placeholder="Search instruments, parameters, or SKU..."
        aria-label="Search instruments"
        className="search-input"
      />

      <input
        type="number"
        name="maxPrice"
        defaultValue={maxPrice}
        placeholder="Max price (€)"
        aria-label="Maximum price in euros"
        min="0"
        step="0.01"
        className="price-input"
      />

      <label className="stock-filter">
        <input
          type="checkbox"
          name="inStock"
          value="true"
          defaultChecked={inStock}
        />
        In stock only
      </label>

      {FACET_FIELDS.flatMap((field) =>
        getValues(params[field.param]).map((value) => (
          <input
            key={`${field.param}:${value}`}
            type="hidden"
            name={field.param}
            value={value}
          />
        ))
      )}
      <button type="submit">Search</button>
    </form>
  );
}
