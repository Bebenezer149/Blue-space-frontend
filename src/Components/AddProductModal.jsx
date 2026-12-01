import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ImagePlus, LoaderCircle, Minus, Plus, Star, X } from "lucide-react";
import { toast } from "../toast";
import { API_URL } from "../config";
import { compressImage } from "../utils/compressImage";
import { uploadImage } from "../utils/uploadImage";

const CATEGORIES = [
  "Food&Drinks",
  "Electronics",
  "Housing&Furniture",
  "Books&Stationery",
  "Jewelries&Accessories",
  "Fitness&Sports",
  "Others",
];
const MAX_EXTRA_PHOTOS = 6;
const STEPS = ["Photos", "Details", "Price & stock"];

const formatCategory = (category) => category.replaceAll("&", " & ");
const formatMoney = (value) =>
  `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Three short steps (photos → details → price & stock) so nothing needs scrolling.
 */
function AddProductModal({ onClose, onCreated }) {
  const [step, setStep] = useState(1);
  const [photos, setPhotos] = useState([]); // [{ file, preview }], first one is the main photo
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const fileInput = useRef(null);
  const photosRef = useRef(photos);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape" && !saving) onClose();
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, saving]);

  // Free the preview URLs when the modal closes.
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.preview)), []);

  async function addPhotos(event) {
    const files = [...(event.target.files || [])];
    event.target.value = "";
    const room = MAX_EXTRA_PHOTOS + 1 - photos.length;
    if (files.length > room) toast.warning(`You can add up to ${MAX_EXTRA_PHOTOS + 1} photos.`);

    const added = [];
    for (const file of files.slice(0, room)) {
      try {
        const compressed = await compressImage(file);
        added.push({ file: compressed, preview: URL.createObjectURL(compressed) });
      } catch (error) {
        toast.error(`${file.name}: ${error.message}`);
      }
    }
    if (added.length) {
      setPhotos((prev) => [...prev, ...added]);
      setErrors((prev) => ({ ...prev, photos: undefined }));
    }
  }

  function removePhoto(index) {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  function makeMain(index) {
    setPhotos((prev) => [prev[index], ...prev.filter((_, i) => i !== index)]);
  }

  function validate(currentStep) {
    const next = {};
    if (currentStep === 1 && photos.length === 0) next.photos = "Add at least one photo of your product.";
    if (currentStep === 2) {
      if (!name.trim()) next.name = "Give your product a name.";
      if (!category) next.category = "Choose a category.";
      if (description.trim().length < 3) next.description = "Describe your product so shoppers know what they're buying.";
    }
    if (currentStep === 3) {
      const parsedPrice = Number(price);
      if (price === "" || !Number.isFinite(parsedPrice) || parsedPrice <= 0) next.price = "Enter a price above 0.";
      if (!Number.isInteger(Number(quantity)) || Number(quantity) < 0) next.quantity = "Enter a whole number of 0 or more.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event) {
    event.preventDefault();
    if (saving || !validate(step)) return;
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    setSaving(true);
    try {
      const [mainUrl, ...extraUrls] = await Promise.all(photos.map((photo) => uploadImage(photo.file)));
      const response = await fetch(`${API_URL}/create-product`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          product_name: name.trim(),
          description: description.trim(),
          category,
          price: Number(price),
          quantity: Number(quantity),
          img: mainUrl,
          images: extraUrls,
        }),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 422 && result?.errors) {
        throw new Error(Object.values(result.errors).flat().join(" "));
      }
      if (!response.ok) throw new Error(result?.message || "Couldn't add the product. Please try again.");

      toast.success(`${name.trim()} is now in your store`);
      onCreated?.(result.product);
      onClose();
    } catch (error) {
      toast.error(error.message || "Couldn't add the product. Please try again.");
      setSaving(false);
    }
  }

  const fieldClass = (hasError) =>
    `w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
      hasError ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-blue-400 focus:ring-blue-100"
    }`;
  const error = (key) => errors[key] && <p className="mt-1.5 text-xs font-medium text-red-600">{errors[key]}</p>;
  const clear = (key) => errors[key] && setErrors((prev) => ({ ...prev, [key]: undefined }));
  const stock = Number(quantity) || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-product-title"
        className="relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-modal-in sm:max-w-lg sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-start gap-3 px-6 pt-6 sm:px-7">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              disabled={saving}
              aria-label="Back"
              className="-ml-2 grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h2 id="add-product-title" className="text-xl font-bold text-slate-900">Add a product</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Step {step} of 3 · {STEPS[step - 1]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="-mr-2 grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-4 flex gap-1.5 px-6 sm:px-7" aria-hidden="true">
          {STEPS.map((label, index) => (
            <span key={label} className={`h-1 flex-1 rounded-full transition ${index < step ? "bg-blue-600" : "bg-slate-200"}`} />
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 sm:px-7 sm:py-5">
          {step === 1 && (
            <div>
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="hidden" onChange={addPhotos} />
              {photos.length === 0 ? (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className={`flex h-56 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition hover:border-blue-300 hover:bg-blue-50/50 ${
                    errors.photos ? "border-red-300 bg-red-50/40" : "border-slate-200"
                  }`}
                >
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-blue-600">
                    <ImagePlus size={22} />
                  </span>
                  <span className="mt-3 text-sm font-semibold text-slate-900">Add product photos</span>
                  <span className="mt-1 text-xs text-slate-500">Up to {MAX_EXTRA_PHOTOS + 1} photos · JPG, PNG or WEBP</span>
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {photos.map((photo, index) => (
                    <div key={photo.preview} className={`group relative aspect-square overflow-hidden rounded-xl bg-slate-100 ${index === 0 ? "ring-2 ring-blue-600" : ""}`}>
                      <img src={photo.preview} alt="" className="h-full w-full object-cover" />
                      {index === 0 ? (
                        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">Main</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makeMain(index)}
                          aria-label="Make this the main photo"
                          title="Make main photo"
                          className="absolute bottom-1.5 left-1.5 grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white/90 text-slate-600 shadow hover:text-blue-600"
                        >
                          <Star size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        aria-label="Remove photo"
                        className="absolute right-1.5 top-1.5 grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white/90 text-slate-600 shadow hover:text-red-600"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  {photos.length <= MAX_EXTRA_PHOTOS && (
                    <button
                      type="button"
                      onClick={() => fileInput.current?.click()}
                      className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 text-slate-500 transition hover:border-blue-300 hover:text-blue-600"
                    >
                      <Plus size={20} />
                      <span className="mt-1 text-xs font-medium">Add</span>
                    </button>
                  )}
                </div>
              )}
              {error("photos")}
              <p className="mt-3 text-xs text-slate-400">
                The main photo shows on your store. Tap the star on another photo to make it the main one. Large photos are compressed automatically.
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <div>
                <label htmlFor="product-name" className="mb-1.5 block text-sm font-medium text-slate-700">Product name</label>
                <input
                  id="product-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clear("name");
                  }}
                  placeholder="e.g. Handwoven Kente Scarf"
                  maxLength={255}
                  autoFocus
                  className={`${fieldClass(errors.name)} h-11`}
                />
                {error("name")}
              </div>
              <div>
                <p className="mb-1.5 text-sm font-medium text-slate-700">Category</p>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Category">
                  {CATEGORIES.map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={category === option}
                      onClick={() => {
                        setCategory(option);
                        clear("category");
                      }}
                      className={`h-8 cursor-pointer rounded-full px-3 text-xs font-semibold transition ${
                        category === option
                          ? "bg-blue-600 text-white"
                          : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {formatCategory(option)}
                    </button>
                  ))}
                </div>
                {error("category")}
              </div>
              <div>
                <label htmlFor="product-description" className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-slate-700">
                  Description
                  <span className="text-xs font-normal text-slate-400">{description.length}/1000</span>
                </label>
                <textarea
                  id="product-description"
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    clear("description");
                  }}
                  placeholder="Material, size, colours, what's included…"
                  className={`${fieldClass(errors.description)} resize-none py-2.5`}
                />
                {error("description")}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-5 sm:grid-cols-[1fr_170px]">
              <div className="space-y-4">
                <div>
                  <label htmlFor="product-price" className="mb-1.5 block text-sm font-medium text-slate-700">Price</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">GH₵</span>
                    <input
                      id="product-price"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={price}
                      onChange={(e) => {
                        setPrice(e.target.value);
                        clear("price");
                      }}
                      placeholder="0.00"
                      autoFocus
                      className={`${fieldClass(errors.price)} h-11 pl-12`}
                    />
                  </div>
                  {error("price")}
                </div>
                <div>
                  <label htmlFor="product-quantity" className="mb-1.5 block text-sm font-medium text-slate-700">Quantity in stock</label>
                  <div className="inline-flex items-center rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(0, (Number(q) || 0) - 1))}
                      aria-label="Decrease quantity"
                      className="grid h-11 w-11 cursor-pointer place-items-center text-slate-600 hover:bg-slate-50"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      id="product-quantity"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={quantity}
                      onChange={(e) => {
                        setQuantity(e.target.value);
                        clear("quantity");
                      }}
                      className="h-11 w-16 border-x border-slate-200 text-center text-sm font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => (Number(q) || 0) + 1)}
                      aria-label="Increase quantity"
                      className="grid h-11 w-11 cursor-pointer place-items-center text-slate-600 hover:bg-slate-50"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  {error("quantity")}
                  <p className="mt-1.5 text-xs text-slate-400">
                    {stock === 0 ? "It will show as sold out until you add stock." : "It's marked sold out automatically when stock runs out."}
                  </p>
                </div>
              </div>

              {/* Live preview of the storefront card */}
              <div>
                <p className="mb-1.5 text-sm font-medium text-slate-700">Preview</p>
                {/* Compact row on phones so this step never scrolls; a full card from sm up. */}
                <div className="flex items-center gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:block sm:p-0">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:aspect-square sm:h-auto sm:w-full sm:rounded-none">
                    {photos[0] && <img src={photos[0].preview} alt="" className="h-full w-full object-cover" />}
                    {stock > 0 && stock <= 5 && (
                      <span className="absolute left-2 top-2 hidden rounded-full sm:inline bg-amber-500 px-2 py-0.5 text-[10px] font-semibold text-white">Only {stock} left</span>
                    )}
                    {stock === 0 && (
                      <span className="absolute left-2 top-2 hidden rounded-full sm:inline bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-white">Sold out</span>
                    )}
                  </div>
                  <div className="min-w-0 sm:p-2.5">
                    {category && <p className="truncate text-[10px] uppercase tracking-wide text-slate-400">{formatCategory(category)}</p>}
                    <p className="truncate text-sm font-semibold text-slate-900">{name || "Product name"}</p>
                    <p className="text-sm font-bold text-slate-900">{formatMoney(price)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 px-6 py-4 sm:px-7">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-wait disabled:bg-blue-400"
          >
            {saving && <LoaderCircle size={17} className="animate-spin" />}
            {saving ? "Uploading photos and saving…" : step < 3 ? "Continue" : "Add product to store"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddProductModal;
