'use strict';

const { z } = require('zod');

const SLUG = /^[a-z0-9-]{1,64}$/;
const IMAGE_PATH = /^(assets|uploads)\/[\w.\-/]+$/;
const MAX_PRICE = 1000000000;

const price = z
  .number({ required_error: 'اكتب السعر', invalid_type_error: 'السعر يجب أن يكون رقماً' })
  .int('السعر يجب أن يكون رقماً صحيحاً')
  .nonnegative('السعر لا يمكن أن يكون سالباً')
  .max(MAX_PRICE, 'السعر كبير جداً');

const detail = z.object({
  label: z.string().trim().min(1, 'اكتب اسم التفصيل، مثل: المادة').max(40, 'اسم التفصيل طويل'),
  value: z.string().trim().min(1, 'اكتب قيمة التفصيل').max(200, 'قيمة التفصيل طويلة')
});

const createItemSchema = z.object({
  collection_id: z.string({ required_error: 'اختر المجموعة' }).regex(SLUG, 'اختر المجموعة'),
  name: z.string({ required_error: 'اكتب اسم المادة' }).trim().min(1, 'اكتب اسم المادة').max(120, 'الاسم طويل'),
  description: z.string().trim().max(1000, 'الوصف طويل (الحد ١٠٠٠ حرف)').optional().nullable(),
  price,
  old_price: price.optional().nullable(),
  status: z.enum(['available', 'soldout', 'hidden']).optional(),
  images: z.array(z.string().regex(IMAGE_PATH, 'مسار الصورة غير صالح')).max(8, 'الحد ٨ صور لكل مادة').optional(),
  details: z.array(detail).max(12, 'الحد ١٢ تفصيل لكل مادة').optional()
});

const updateItemSchema = createItemSchema.partial();

const reorderItemsSchema = z.object({
  collection_id: z.string().regex(SLUG),
  order: z.array(z.string().regex(SLUG)).min(1, 'قائمة الترتيب مطلوبة')
});

module.exports = { createItemSchema, updateItemSchema, reorderItemsSchema };
