import { saveProductAction } from "@/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Field, ProductPhoto } from "@/components/ui";
import type { Product } from "@/db";
import { centsToInput } from "@/lib/format";

export function ProductForm({ product, categories }: { product?: Product; categories: string[] }) {
  return (
    <ActionForm action={saveProductAction} className="stack form-wide" key={product?.stock}>
      {product && <input type="hidden" name="id" value={product.id} />}
      {product && <input type="hidden" name="seenStock" value={product.stock} />}
      <Field label="Nome"><input name="name" defaultValue={product?.name} required maxLength={200} /></Field>
      <div className="grid-2">
        <Field label="Categoria" hint="Escolha uma existente ou digite uma nova.">
          <input name="category" list="categorias" defaultValue={product?.category} required maxLength={60} />
          <datalist id="categorias">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="Preço (R$)"><input name="price" inputMode="decimal" placeholder="189,90" defaultValue={centsToInput(product?.priceCents)} required /></Field>
        <Field label="Estoque"><input type="number" name="stock" min={0} defaultValue={product?.stock ?? 0} required /></Field>
        <Field label="Tensão">
          <select name="voltage" defaultValue={product?.voltage ?? ""}>
            <option value="">Não se aplica</option>
            <option>127 V</option><option>220 V</option><option>Bivolt</option>
          </select>
        </Field>
        <Field label="Diâmetro em cm (opcional)"><input type="number" name="diameterCm" min={1} defaultValue={product?.diameterCm ?? ""} /></Field>
      </div>
      <Field label="Descrição"><textarea name="description" rows={6} defaultValue={product?.description} maxLength={4000} /></Field>
      {product?.imageId && <div className="photo-preview"><ProductPhoto product={product} /></div>}
      <Field label={product?.imageId ? "Trocar foto" : "Foto"} hint="JPG, PNG ou WebP, até 2 MB.">
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" />
      </Field>
      <label className="check"><input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Mostrar no site</label>
      <div><button className="button">Salvar produto</button></div>
    </ActionForm>
  );
}
