import 'dotenv/config';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import mongoose from 'mongoose';

export const STAGING_DATABASE='gigmatch_staging';

// Never infer a database from the driver default or reuse MONGO_URI.
export function validateStagingUri(uri){
  if(typeof uri!=='string'||!uri)throw new Error('Set MONGO_STAGING_URI separately');
  let url;
  try{url=new URL(uri);}catch{throw new Error('Invalid staging MongoDB URI');}
  if(url.protocol!=='mongodb+srv:'||!url.hostname.endsWith('.mongodb.net')||url.pathname!=='/'+STAGING_DATABASE||!url.username||!url.password){
    throw new Error('Expected an authenticated Atlas SRV URI explicitly targeting gigmatch_staging');
  }
  return uri;
}

export async function verifyStaging(uri){
  const {MongoClient}=mongoose.mongo;
  const client=new MongoClient(validateStagingUri(uri),{serverSelectionTimeoutMS:10000,connectTimeoutMS:10000});
  const name='__gigmatch_smoke_'+crypto.randomBytes(12).toString('hex');
  let collection,session;
  try{
    await client.connect();
    const db=client.db(STAGING_DATABASE);
    await db.command({ping:1});
    collection=await db.createCollection(name);
    session=client.startSession();
    const marker=crypto.randomBytes(16).toString('hex');
    await session.withTransaction(async()=>{
      const result=await collection.insertOne({marker,checked:false},{session});
      const read=await collection.findOne({_id:result.insertedId,marker},{session});
      if(!read)throw new Error('Staging read verification failed');
      const update=await collection.updateOne({_id:result.insertedId},{$set:{checked:true}},{session});
      if(update.modifiedCount!==1)throw new Error('Staging update verification failed');
    });
    if(await collection.countDocuments({marker,checked:true})!==1)throw new Error('Staging transaction verification failed');
    console.log('Atlas staging ping, read/write and transaction checks passed');
  }finally{
    try{if(session)await session.endSession();}finally{
      try{
        // Only remove this invocation's newly created temporary collection.
        // Never drop the staging database or touch application collections.
        if(collection)await collection.drop();
      }finally{await client.close();}
    }
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{await verifyStaging(process.env.MONGO_STAGING_URI);}
  catch(error){
    // Keep URI, credentials, driver messages and connection details out of logs.
    console.error('Atlas staging verification failed:',error.name);
    process.exitCode=1;
  }
}
