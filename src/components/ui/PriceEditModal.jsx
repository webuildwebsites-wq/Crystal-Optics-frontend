import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@iconify/react';

const formatINR = (val) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return '0.00';
    return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/**
 * PriceEditModal
 *
 * Allows authorized users during order creation to edit a product's selling price
 * and choose whether the change applies to:
 *   - ORDER_ONLY : Only this current order (no DB price update)
 *   - PERMANENT  : This order AND permanently saved as the default price for THIS customer
 *                  for THIS product (future orders auto-apply it; old orders remain untouched)
 */
const PriceEditModal = ({
    isOpen,
    onClose,
    product,
    customerName = '',
    hasCustomer = false,
    onApply,
    onReset,
}) => {
    const [newPrice, setNewPrice] = useState('');
    const [mode, setMode] = useState('ORDER_ONLY');
    const [error, setError] = useState('');
    const inputRef = useRef(null);

    const hasProductId = Boolean(product?.productId);
    const canSavePermanently = hasCustomer && hasProductId;

    const currentPrice = Number(product?.price ?? 0);
    const originalResolvedPrice = Number(
        product?.originalResolvedPrice !== undefined && product?.originalResolvedPrice !== null
            ? product.originalResolvedPrice
            : (product?.basePrice ?? currentPrice)
    );
    const defaultCatalogPrice = Number(
        product?.defaultPrice !== undefined && product?.defaultPrice !== null
            ? product.defaultPrice
            : originalResolvedPrice
    );

    useEffect(() => {
        if (!isOpen || !product) return;
        setNewPrice(currentPrice !== undefined && currentPrice !== null ? String(currentPrice) : '0');
        const initialMode = product.priceUpdateMode === 'PERMANENT' && canSavePermanently
            ? 'PERMANENT'
            : 'ORDER_ONLY';
        setMode(initialMode);
        setError('');
        setTimeout(() => {
            inputRef.current?.focus();
            inputRef.current?.select();
        }, 40);
    }, [isOpen, product, currentPrice, canSavePermanently]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen || !product) return null;

    const parsedPrice = Number(newPrice);
    const isValidPrice = newPrice !== '' && Number.isFinite(parsedPrice) && parsedPrice >= 0;
    const diff = isValidPrice ? parsedPrice - originalResolvedPrice : 0;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!isValidPrice) {
            setError('Please enter a valid price (0 or greater).');
            return;
        }
        if (mode === 'PERMANENT' && !canSavePermanently) {
            setError('Select a customer and catalog product to update price permanently.');
            return;
        }
        onApply({
            price: parsedPrice,
            mode,
        });
        onClose();
    };

    return createPortal(
        <div
            className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#eaf4fb] text-[#1F618D] flex items-center justify-center shrink-0">
                            <Icon icon="lucide:badge-indian-rupee" className="text-lg" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-800 leading-tight">
                                Edit Product Price
                            </h3>
                            <p className="text-[11px] font-semibold text-slate-500 truncate">
                                {product.productName || product.itemName || 'Product'}
                                {product.productCode ? ` · ${product.productCode}` : ''}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
                    >
                        <Icon icon="lucide:x" className="text-lg" />
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Price context summary */}
                    <div className="grid grid-cols-2 gap-2.5">
                        <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                Default Product Price
                            </div>
                            <div className="text-sm font-extrabold text-slate-700 mt-0.5">
                                ₹{formatINR(defaultCatalogPrice)}
                            </div>
                        </div>
                        <div className={`px-3.5 py-2.5 rounded-xl border ${
                            product.isCustomerPrice
                                ? 'bg-emerald-50/70 border-emerald-200'
                                : 'bg-slate-50 border-slate-100'
                        }`}>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                {product.isCustomerPrice ? 'Current Customer Price' : 'Active Rate'}
                            </div>
                            <div className={`text-sm font-extrabold mt-0.5 ${
                                product.isCustomerPrice ? 'text-emerald-700' : 'text-slate-700'
                            }`}>
                                ₹{formatINR(originalResolvedPrice)}
                            </div>
                        </div>
                    </div>

                    {/* New Price Input */}
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                                New Price (₹)
                            </label>
                            {isValidPrice && Math.abs(diff) > 0.001 && (
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    diff > 0
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}>
                                    {diff > 0 ? `+₹${formatINR(diff)}` : `-₹${formatINR(Math.abs(diff))}`}
                                </span>
                            )}
                        </div>
                        <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                                ₹
                            </span>
                            <input
                                ref={inputRef}
                                type="number"
                                step="any"
                                min="0"
                                value={newPrice}
                                onChange={(e) => {
                                    setNewPrice(e.target.value);
                                    if (error) setError('');
                                }}
                                className="w-full pl-8 pr-4 py-3 text-base font-extrabold text-slate-800 bg-white border-2 border-slate-200 rounded-xl outline-none focus:border-[#2980B9] focus:ring-4 focus:ring-[#2980B9]/10 transition-all"
                                placeholder="Enter new price"
                            />
                        </div>
                        {error && (
                            <p className="text-[11px] font-semibold text-red-600 mt-1.5 flex items-center gap-1">
                                <Icon icon="lucide:alert-circle" className="text-xs" />
                                {error}
                            </p>
                        )}
                    </div>

                    {/* Two Scope Options */}
                    <div className="space-y-2.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Apply Change To
                        </div>

                        {/* Option 1: This Order Only */}
                        <button
                            type="button"
                            onClick={() => setMode('ORDER_ONLY')}
                            className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 ${
                                mode === 'ORDER_ONLY'
                                    ? 'border-amber-400 bg-amber-50/50 shadow-2xs'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                        >
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 shrink-0 ${
                                mode === 'ORDER_ONLY' ? 'border-amber-500 bg-amber-500' : 'border-slate-300'
                            }`}>
                                {mode === 'ORDER_ONLY' && <div className="w-2 h-2 rounded-full bg-white" />}
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                    This Order Only
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 uppercase">
                                        Temporary
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">
                                    Changes price only for this current order. Future orders will keep the existing price.
                                </p>
                            </div>
                        </button>

                        {/* Option 2: Update Permanently for this customer */}
                        <button
                            type="button"
                            disabled={!canSavePermanently}
                            onClick={() => canSavePermanently && setMode('PERMANENT')}
                            className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 ${
                                !canSavePermanently
                                    ? 'border-slate-100 bg-slate-50 opacity-60 cursor-not-allowed'
                                    : mode === 'PERMANENT'
                                        ? 'border-[#2980B9] bg-[#eaf4fb]/60 shadow-2xs'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                        >
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 shrink-0 ${
                                mode === 'PERMANENT' && canSavePermanently
                                    ? 'border-[#2980B9] bg-[#2980B9]'
                                    : 'border-slate-300'
                            }`}>
                                {mode === 'PERMANENT' && canSavePermanently && (
                                    <div className="w-2 h-2 rounded-full bg-white" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 flex-wrap">
                                    Update Permanently
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-[#1F618D] uppercase">
                                        Customer Specific
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">
                                    {canSavePermanently ? (
                                        <>
                                            Saves as the default price for{' '}
                                            <span className="font-bold text-slate-700">{customerName || 'this customer'}</span>{' '}
                                            for this product on all future orders. Old orders stay unchanged.
                                        </>
                                    ) : (
                                        'Select a customer and catalog product first to save a permanent customer price.'
                                    )}
                                </p>
                            </div>
                        </button>
                    </div>

                    {/* Footer Buttons */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                        {product.priceEdited && onReset ? (
                            <button
                                type="button"
                                onClick={() => {
                                    onReset();
                                    onClose();
                                }}
                                className="text-[11px] font-bold text-slate-500 hover:text-red-600 transition-colors flex items-center gap-1"
                            >
                                <Icon icon="lucide:rotate-ccw" className="text-xs" />
                                Reset
                            </button>
                        ) : (
                            <span />
                        )}
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2.5 text-xs font-bold text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="px-5 py-2.5 text-xs font-bold text-white bg-[#2980B9] hover:bg-[#2471A3] rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                            >
                                <Icon icon="lucide:check" className="text-sm" />
                                Apply Price
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default PriceEditModal;
