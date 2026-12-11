const express = require("express");
const app = express();
const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");
const userModel = require("./models/user");
const postModel = require("./models/post");
const jwt = require("jsonwebtoken");

app.set("view engine","ejs");
app.use(express.json());
app.use(express.urlencoded({extended : true}));
app.use(express.static("public"));
app.use(cookieParser());

app.get("/",function(req,res){
    res.render("index");
});
app.get("/login",function(req,res){
    res.render("login");
});
app.get("/profile",isLoggedIn,async function(req,res){
    let user = await userModel.findOne({email: req.user.email}).populate("posts");
    res.render("profile",{user});
});
app.post("/post",isLoggedIn,async function(req,res){
    let user = await userModel.findOne({email: req.user.email});
    let content = req.body.content;
    let post = await postModel.create({
        user: user._id,
        content: content 
    });
    user.posts.push(post._id);
    await user.save();
    res.redirect("/profile");
});


app.post("/createaccount", async function(req,res) {
    try {
        let {name,username,password,email,age} = req.body;

        let existingUser = await userModel.findOne({email});

        if(existingUser) {
            return res.status(409).send("User Already Registered");
        }

        bcrypt.genSalt(10, function(err,salt) {
            if(err) return res.status(500).send("Error generating salt");

            bcrypt.hash(password,salt,async function(err,hash) {
                if(err) return res.status(500).send("Error hashing password");

                try {
                    let user = await userModel.create({
                        name,
                        username,
                        email,
                        password: hash,
                        age
                    });

                    let token = jwt.sign({
                        email: email,
                        userid: user._id
                    }, "shhhh");

                    res.cookie("token",token, {
                        httpOnly: true,
                        sameSite: "lax"
                    });

                    res.send("Registered Successfully");
                }
                catch(err) {
                    res.status(500).send("Account creation failed");
                }
            });
        });
    }
    catch(err) {
        res.status(500).send("Something went wrong");
    }
});


app.post("/login", async function(req,res) {

    let {email,password} = req.body;

    console.log("Email:", email);
    console.log("Password received:", !!password);

    let user = await userModel.findOne({email});

    console.log("User found:", !!user);

    if(!user) {
        return res.status(500).send("Not registered");
    }

    bcrypt.compare(password,user.password,function(err,result) {

        console.log("Bcrypt error:", err);
        console.log("Password matched:", result);

        if(err) {
            return res.status(500).send("Something went wrong");
        }

        if(result) {
            let token = jwt.sign({
                email: email,
                userid: user._id
            }, "shhhh");

            res.cookie("token",token);
            return res.status(200).redirect("/profile");
        }
        else {
            return res.redirect("/login");
        }
    });
});
app.get("/logout",function(req,res){
    res.clearCookie("token");
    res.redirect("/login");
});

function isLoggedIn(req,res,next){
    if(!req.cookies.token) {
        return res.redirect("/login");
    }
    else {
        let data = jwt.verify(req.cookies.token,"shhhh");
        req.user = data;
        next();
    }
}
app.listen(3000);