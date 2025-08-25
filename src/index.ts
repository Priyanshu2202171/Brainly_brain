import express from 'express'
import mongoose from 'mongoose'
import {z} from 'zod'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { Request, Response } from 'express';
import  {userModel,ContentModel, LinkModel } from './db'
import { userMiddleware } from './middleware'
import { random } from './utils'
import cors from 'cors'

const JWT_USER_SECRET='qwechismbdid'

const app = express();
app.use(express.json())
app.use(cors())

app.post('/api/v1/signup', async (req,res)=>{


    const reqbody=z.object({
        username:z.string().min(3).max(20),
        password:z.string().min(5).max(20)
        .refine((password)=>/[a-z]/.test(password),{
            message:"password must contain a small alphabhet"
        })
        .refine((password)=>/[A-Z]/.test(password),{
            message:"password must contain a capital alphabhet"
        })
        .refine((password)=>/[0-9]/.test(password),{
            message:"password must contain a digit"
        })
        .refine((password)=>/[!@#$%^&*]/.test(password),{
            message:"password must contain a small special character"
        })
    })

    const bodyparse=reqbody.safeParse(req.body);

    if(!bodyparse.success){
        res.status(411).json({
            message:"invalid data given",
            error:bodyparse.error.issues[0].message,
        })
        return
    }

    try{

        const username=req.body.username;
        const password=req.body.password;

        if (!username) {
            res.status(400).json({ error: "Username is required." });
            return
          }
          const findone = await userModel.findOne({ username });
          if(findone){
            res.status(400).json({ error: "Username already exist" });
            return
          }

        const hashpass=await bcrypt.hash(password,5);// hashed the password

        userModel.create({
            username:username,
            password:hashpass
        })

        res.status(200).json({
            message:"user signed up"
        })

    }catch(e){
        res.status(411).json({
            message:"use already exist or something wrong happens"
        })
    }

})

app.post('/api/v1/signin', async (req:Request , res:Response) : Promise<void> => {
    try {

      const { username, password } = req.body;
  
      if (!username || !password) { 
        res.status(400).json({ error: 'Username and password are required.' });
        return 
      }
  
      const findone = await userModel.findOne({ username });
  
      if (!findone) {
         res.status(404).json({ error: 'User not found.' });
         return
      }
  
      const isMatch = await bcrypt.compare(password, findone.password);
  
      if (!isMatch) {
        res.status(401).json({ error: 'Invalid credentials.' });
        return 
      }
  
      // Success response
      let token = jwt.sign({
        _id: findone._id.toString()
    }, JWT_USER_SECRET)
          res.send({
            token: token
          })
    //   res.status(200).json({ message: 'Login successful.' });
  
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

app.post('/api/v1/content', userMiddleware , async (req,res)=>{

    const {link,title,type}=req.body;
    console.log(req.body);

    await ContentModel.create({
        link,title,
        //@ts-ignore
        userId:req.userId,
        tags:[],
        type:type
    })
    
    res.json({message:"content added"})
})

app.get('/api/v1/content',userMiddleware,async (req,res)=>{
 
    //@ts-ignore
    const userId=req.userId;
    const content=await ContentModel.find({userId:userId}).populate("userId",'username');  //look in the db.ts i have used ref:'user'
    res.json({content});                                                                     //i.e i can populte in user data
})

app.delete('/api/v1/content',userMiddleware,async (req,res)=>{
    
    const _id=req.query._id;
     //@ts-ignore
     const result = await ContentModel.deleteOne({ _id, userId: req.userId });
     if (result.deletedCount === 0) {
         res.status(404).json({ message: "Content not found or not authorized" });
         return
     }
     res.json({ message: "Deleted successfully" });
})

app.post('/api/v1/brain/share', userMiddleware,async (req,res)=>{
    const share=req.body.share;

    if(share){
        //@ts-ignore
        const existinglink=await LinkModel.findOne({userId:req.userId});

        if(existinglink){
            res.json({hash:existinglink.hash})
            return 
        }

        const hash=random(10);
        await LinkModel.create({
            //@ts-ignore
            userId:req.userId,hash
        })
        res.json({hash})
    }else{
        //@ts-ignore
        await LinkModel.deleteOne({userId:req.userId})
        res.json({message:"Removed link"})
    }
   

})

app.get('/api/v1/brain/:sharelink',async (req,res)=>{

    const hash=req.params.sharelink;

    const link=await LinkModel.findOne({hash});
    if(!link){
        res.status(404).json({
            messahe:"Invalid share link"
        })
        return ;
    }

    const content=await ContentModel.find({userId:link.userId})
    const user=await userModel.findOne({_id:link.userId})

    if(!user){
        res.status(404).json({message:"User not found"})
        return 
    }
    res.json({
        username:user.username,
        content
    })
 
})


app.listen(3000,()=>{
    console.log('server started')
})

