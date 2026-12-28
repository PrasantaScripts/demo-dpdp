// Sticky positioning for pinned columns. Pinned cells need an opaque surface
// so the cells scrolling underneath do not show through.

/** Width for every cell; plus sticky offsets when the column is pinned. */
export function pinnedCellStyle(column) {
  const style = { width: column.getSize(), minWidth: column.getSize(), maxWidth: column.getSize() };
  const pinned = column.getIsPinned();
  if (pinned === 'left') {
    style.position = 'sticky';
    style.left = column.getStart('left');
    style.zIndex = 1;
  } else if (pinned === 'right') {
    style.position = 'sticky';
    style.right = column.getAfter('right');
    style.zIndex = 1;
  }
  return style;
}

/** A 1px divider on the inner edge of the pinned group. */
export function pinnedEdgeClass(column) {
  const pinned = column.getIsPinned();
  if (pinned === 'left' && column.getIsLastColumn('left')) return 'border-r border-r-border';
  if (pinned === 'right' && column.getIsFirstColumn('right')) return 'border-l border-l-border';
  return '';
}
