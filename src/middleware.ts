import { Request,Response, NextFunction } from "express";
import jwt from 'jsonwebtoken'

const JWT_USER_SECRET='qwechismbdid'
export const userMiddleware = async (req:Request,res:Response,next:NextFunction)=>{

    const token=req.headers['authorization'];
    if(!token){
        res.status(401).json({
            message:"token missing"
        })
        return 
    }
    const decodes=jwt.verify(token,JWT_USER_SECRET)
    if(decodes){
        //@ts-ignore
        req.userId=decodes._id;
        next();
    }
    
    else{

        res.status(401).json({
            message:"you are not signed in"
        })
    }

}