const mongoose = require("mongoose");
const post = require("./post");
const { hash } = require("bcrypt");

mongoose.connect("mongodb://127.0.0.1:27017/postapp");

const userScheme = mongoose.Schema({
    name: String,
    username: String,
    password: String,
    email: String,
    age: String,
    posts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "post"
    }]
});
module.exports = mongoose.model("user",userScheme);