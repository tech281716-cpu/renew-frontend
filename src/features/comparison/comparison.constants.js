export const COMPARE_STORAGE_KEY = 'aw_compare_products_v1'
export const COMPARE_CHANGE_EVENT = 'aw-compare-products-change'

export const MIN_COMPARE_PRODUCTS = 2
export const MAX_COMPARE_PRODUCTS = 4

export const COMPARE_FEEDBACK = Object.freeze({
  added: {
    code: 'added',
    type: 'success',
    message: 'Added to comparison.',
  },
  removed: {
    code: 'removed',
    type: 'info',
    message: 'Removed from comparison.',
  },
  cleared: {
    code: 'cleared',
    type: 'info',
    message: 'Comparison cleared.',
  },
  already_selected: {
    code: 'already_selected',
    type: 'info',
    message: 'This product is already in comparison.',
  },
  category_mismatch: {
    code: 'category_mismatch',
    type: 'warning',
    message: 'Choose products from the same category to compare.',
  },
  max_reached: {
    code: 'max_reached',
    type: 'warning',
    message: 'You can compare up to 4 products.',
  },
  min_required: {
    code: 'min_required',
    type: 'info',
    message: 'Select at least 2 products to compare.',
  },
  invalid_product: {
    code: 'invalid_product',
    type: 'error',
    message: 'This product cannot be added to comparison.',
  },
  unavailable: {
    code: 'unavailable',
    type: 'warning',
    message: 'This product is no longer available.',
  },
})
