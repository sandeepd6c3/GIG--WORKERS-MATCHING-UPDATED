import Category from '../models/Category.js';
import Worker from '../models/Worker.js';
import ApiError from '../utils/ApiError.js';
export async function getCategories(req,res,next){try{
  const categories=await Category.find().sort({name:1}).lean();
  const counts=await Worker.aggregate([{$match:{isVerified:true}},{$group:{_id:'$categoryName',count:{$sum:1}}}]);
  const map=new Map(counts.map(c=>[c._id,c.count]));
  res.json(categories.map(c=>({...c,count:map.get(c.name)||0})));
}catch(e){next(e);}}
export async function getCategoryBySlug(req,res,next){try{
  const category=await Category.findOne({slug:req.params.slug}).lean();
  if(!category)throw ApiError.notFound('Category not found');
  res.json({...category,count:await Worker.countDocuments({isVerified:true,categoryName:category.name})});
}catch(e){next(e);}}
