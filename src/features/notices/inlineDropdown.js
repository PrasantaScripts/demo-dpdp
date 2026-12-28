// The selects and language menus inside the notice sheets and the New notice
// dialog are inline dropdowns (they render inside the overlay). While one is
// open, Escape belongs to it: the overlay around it stays open.
//
//   const contentRef = useRef(null);
//   <SheetContent ref={contentRef} onEscapeKeyDown={keepOpenWhileDropdownOpen(contentRef)}>
export function keepOpenWhileDropdownOpen(contentRef) {
  return (event) => {
    const content = contentRef.current;
    if (content && content.querySelector('[aria-expanded="true"]')) event.preventDefault();
  };
}
