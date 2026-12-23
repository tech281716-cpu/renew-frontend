import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

const CAPACITY_UNITS = ['W', 'kW', 'kWh', 'Ah', 'V', 'A']

export function MarketplaceFilterPanel({
  hideCategory = false,
  categories = [],
  brands = [],
  specPresets = [],
  filters,
  onUpdate,
  onClear,
  activeFilterCount = 0,
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const moreActiveCount = [
    filters.brand,
    filters.capacityUnit,
    filters.minRating,
    filters.specKey,
    filters.specValue,
    filters.subsidy === 'true' ? 'true' : '',
  ].filter(Boolean).length

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="mkt-sidebar-head">
        <h2>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</h2>
        {activeFilterCount > 0 && (
          <button type="button" className="button button-outline" style={{ minHeight: 32, padding: '0 10px', fontSize: 11 }} onClick={onClear}>
            Reset
          </button>
        )}
      </div>

      {!hideCategory && (
        <div className="mkt-filter-group">
          <label className="mkt-filter-label" htmlFor="mkt-filter-category">Category</label>
          <select
            id="mkt-filter-category"
            className="mkt-select"
            value={filters.category}
            onChange={(e) => onUpdate({ category: e.target.value })}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name} ({c.eligibleProductCount})</option>
            ))}
          </select>
        </div>
      )}

      <div className="mkt-filter-group">
        <span className="mkt-filter-label">Price range (INR)</span>
        <div className="mkt-range-pair">
          <input
            type="number"
            min="0"
            className="mkt-input"
            aria-label="Minimum price INR"
            placeholder="Min ₹"
            value={filters.minPriceInr}
            onChange={(e) => onUpdate({ minPrice: e.target.value })}
          />
          <input
            type="number"
            min="0"
            className="mkt-input"
            aria-label="Maximum price INR"
            placeholder="Max ₹"
            value={filters.maxPriceInr}
            onChange={(e) => onUpdate({ maxPrice: e.target.value })}
          />
        </div>
      </div>

      <div className="mkt-filter-group">
        <span className="mkt-filter-label">Availability</span>
        <label className="mkt-checkbox-row">
          <input
            type="checkbox"
            checked={filters.inStock === 'true'}
            onChange={(e) => onUpdate({ inStock: e.target.checked ? 'true' : 'all' })}
          />
          <span>In stock only</span>
        </label>
      </div>

      <button
        type="button"
        className="mkt-more-filters-btn"
        aria-expanded={moreOpen}
        aria-controls="mkt-more-filters-group"
        onClick={() => setMoreOpen((prev) => !prev)}
      >
        <span>
          More filters{moreActiveCount > 0 ? ` (${moreActiveCount})` : ''}
        </span>
        <ChevronDown
          size={15}
          aria-hidden="true"
          style={{
            transform: moreOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform var(--dur-base) var(--ease-out)',
          }}
        />
      </button>

      {moreOpen && (
        <div id="mkt-more-filters-group" style={{ display: 'grid', gap: 16 }}>
          <div className="mkt-filter-group">
            <label className="mkt-filter-label" htmlFor="mkt-filter-brand">Brand</label>
            <select
              id="mkt-filter-brand"
              className="mkt-select"
              value={filters.brand}
              onChange={(e) => onUpdate({ brand: e.target.value })}
            >
              <option value="">All brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.slug}>{b.name} ({b.eligibleProductCount})</option>
              ))}
            </select>
          </div>

      <div className="mkt-filter-group">
        <label className="mkt-filter-label" htmlFor="mkt-filter-cap-unit">Capacity</label>
        <select
          id="mkt-filter-cap-unit"
          className="mkt-select"
          value={filters.capacityUnit}
          onChange={(e) =>
            onUpdate({
              capacityUnit: e.target.value,
              minCapacity: e.target.value ? filters.minCapacity : '',
              maxCapacity: e.target.value ? filters.maxCapacity : '',
            })
          }
        >
          <option value="">Any capacity unit</option>
          {CAPACITY_UNITS.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>

        {filters.capacityUnit && (
          <div className="mkt-range-pair">
            <input
              type="number"
              min="0"
              step="any"
              className="mkt-input"
              aria-label="Minimum capacity"
              placeholder={`Min ${filters.capacityUnit}`}
              value={filters.minCapacity}
              onChange={(e) => onUpdate({ minCapacity: e.target.value })}
            />
            <input
              type="number"
              min="0"
              step="any"
              className="mkt-input"
              aria-label="Maximum capacity"
              placeholder={`Max ${filters.capacityUnit}`}
              value={filters.maxCapacity}
              onChange={(e) => onUpdate({ maxCapacity: e.target.value })}
            />
          </div>
        )}
      </div>

      <div className="mkt-filter-group">
        <label className="mkt-filter-label" htmlFor="mkt-filter-rating">Customer rating</label>
        <select
          id="mkt-filter-rating"
          className="mkt-select"
          value={filters.minRating}
          onChange={(e) => onUpdate({ minRating: e.target.value })}
        >
          <option value="">Any rating</option>
          <option value="4">4★ &amp; above</option>
          <option value="3">3★ &amp; above</option>
        </select>
      </div>

      <div className="mkt-filter-group">
        <span className="mkt-filter-label">Technical specification</span>
        <input
          type="text"
          className="mkt-input"
          list="catalog-spec-presets"
          aria-label="Filter by specification name"
          placeholder="Spec (e.g. Cell Type)"
          value={filters.specKey}
          onChange={(e) => onUpdate({ specKey: e.target.value })}
        />
        {specPresets.length > 0 && (
          <datalist id="catalog-spec-presets">
            {specPresets.map((preset) => (
              <option key={preset} value={preset} />
            ))}
          </datalist>
        )}
        <input
          type="text"
          className="mkt-input"
          aria-label="Filter by specification value"
          placeholder="Value (e.g. Mono)"
          value={filters.specValue}
          onChange={(e) => onUpdate({ specValue: e.target.value })}
        />
      </div>

          <div className="mkt-filter-group">
            <span className="mkt-filter-label">Schemes</span>
            <label className="mkt-checkbox-row">
              <input
                type="checkbox"
                checked={filters.subsidy === 'true'}
                onChange={(e) => onUpdate({ subsidy: e.target.checked ? 'true' : 'all' })}
              />
              <span>Approved subsidy</span>
            </label>
          </div>
        </div>
      )}
    </div>
  )
}
