import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis-right');
  pages.push(totalPages);
  return pages;
}

export default function Pagination({
  page = 1,
  pageSize = 10,
  totalItems = 0,
  itemLabel = 'data',
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <div className="p-3 border-t border-[#DEDCCF] bg-[#F7F4ED]/50 flex flex-wrap items-center justify-between gap-2 text-xs text-[#625D53]">
      <div className="flex flex-wrap items-center gap-2">
        <span>
          Menampilkan{' '}
          <span className="font-bold text-[#252922]">
            {totalItems === 0 ? '0' : `${startItem}-${endItem}`}
          </span>{' '}
          dari <span className="font-bold text-[#252922]">{totalItems}</span> {itemLabel}
        </span>
        {onPageSizeChange && (
          <select
            aria-label="Jumlah data per halaman"
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="px-2 py-1 border border-[#DEDCCF] rounded-control bg-white font-bold text-[#252922] text-xs focus:outline-none focus:border-[#234536]"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / halaman
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="p-1.5 rounded-control border border-[#DEDCCF] bg-white hover:bg-[#F7F4ED] text-[#252922] disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {pageNumbers.map((item) =>
          typeof item === 'string' ? (
            <span key={item} className="px-1.5 text-[#8C877D] select-none">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === currentPage ? 'page' : undefined}
              onClick={() => onPageChange(item)}
              className={`min-w-[28px] px-2 py-1 rounded-control font-bold transition ${
                item === currentPage
                  ? 'bg-[#234536] text-white shadow-2xs'
                  : 'border border-[#DEDCCF] bg-white hover:bg-[#F7F4ED] text-[#252922]'
              }`}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          aria-label="Halaman berikutnya"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="p-1.5 rounded-control border border-[#DEDCCF] bg-white hover:bg-[#F7F4ED] text-[#252922] disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
