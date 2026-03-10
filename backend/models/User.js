const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
{
  fullName: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: true,
    minlength: 6
  },

  phone: {
    type: String,
    default: ''
  },

  profileImage: {
    type: String,
    default: ''
  },

  addresses: [
    {
      name: String,
      phone: String,
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
      isDefault: {
        type: Boolean,
        default: false
      }
    }
  ],

  isAdmin: {
    type: Boolean,
    default: false
  }

},
{
  timestamps: true
}
);

//
// HASH PASSWORD BEFORE SAVING
// (Fixed version – no next() used)
//
userSchema.pre('save', async function () {

  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);

});


//
// COMPARE PASSWORD METHOD (for login)
//
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};


//
// GENERATE JWT TOKEN
//
userSchema.methods.generateToken = function () {
  return jwt.sign(
    { userId: this._id },
    process.env.JWT_SECRET || 'myntra-secret-key',
    { expiresIn: '7d' }
  );
};


module.exports = mongoose.model('User', userSchema);