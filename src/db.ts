import mongoose ,{model,Schema} from 'mongoose'
import { string } from 'zod'
//copied from
//https://github.com/irohandev/WebDev-DevOps-Cohort-3.0/blob/main/Week-15%20Second%20Brain%20App%20%7BProject%7D/Day-1%20Backend/Lecture%20Codes/src/db.ts
mongoose.connect('mongodb://localhost:27017/brainly')
 
const userSchema=new mongoose.Schema({
    username:{type:String,unique:true,required:true},
    password:{type:String,required:true}
})

export const userModel=model("user",userSchema)

const ContentSchema=new mongoose.Schema({
    title:{type:String,required:true},
    link:{type:String,required:true},
    type:String,
    tags:[{type:mongoose.Types.ObjectId,ref:'tag'}],
    userId:{
        type:mongoose.Types.ObjectId,
        ref:"user",
        required:true
    }
})

export const ContentModel= model("Content",ContentSchema)

const LinkSchema=new Schema({
    hash:String,
    userId:{type:mongoose.Types.ObjectId,ref:'user',required:true,unique:true}
})

export const LinkModel=model('Links',LinkSchema)