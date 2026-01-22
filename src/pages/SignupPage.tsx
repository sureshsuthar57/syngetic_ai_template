import React, { useState, useRef, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { useSyncHeight } from "@/utils/hooks/useSyncHeight";

interface FormValues {
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

const SignupSchema = Yup.object().shape({
  email: Yup.string()
    .email("Please enter a valid email")
    .required("Email is required"),
  password: Yup.string()
    .min(8, "Password must be at least 8 characters")
    .required("Password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password"), ""], "Passwords must match")
    .required("Confirm password is required"),
  acceptTerms: Yup.boolean().oneOf(
    [true],
    "You must agree to the Terms and Conditions"
  ),
});

const SignupPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { ref: formRef, height: formHeight } = useSyncHeight();

  const initialValues: FormValues = {
    email: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
  };

  const handleSubmit = (values: FormValues) => {
    console.log("Form submit values =>", values);
    // call API here
  };

  return (
    <div className="bg-[#0C1116] font-sans h-[100vh] flex items-center justify-center px-4 lg:px-6 xl:px-4">
      <div className="grid grid-cols-12 gap-8 xl:gap-12">
        <div ref={formRef} className="col-span-12  w-full lg:col-span-6 signup-card">
          <div className="flex justify-center">
            <div className="logo-glow-wrapper">
              <div className="logo-glow" />
              <img src="Logo.png" alt="logo" />
            </div>
          </div>
          <div className="flex flex-col items-center mt-10">
            <h2 className="text-[24px] font-semibold text-white">
              Create Your Syngentix Account
            </h2>
            <p className="text-[#BDC9F5] text-[14px] mt-2 mb-6">
              Sign up to access and manage your workflow efficiently.
            </p>
          </div>
          <Formik
            initialValues={initialValues}
            validationSchema={SignupSchema}
            onSubmit={handleSubmit}
          >
            {({ isSubmitting }) => (
              <Form className="space-y-5">
                <div>
                  <label className="text-[#E2E8F0] text-[14px]">Email Id</label>
                  <Field
                    name="email"
                    type="email"
                    className="w-full mt-1 px-4 py-2 rounded-xl"
                    placeholder="Please enter your email address"
                  />
                  <ErrorMessage
                    name="email"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>
                <div className="relative">
                  <label className="text-[#E2E8F0] text-[14px]">
                    Create Password
                  </label>
                  <Field name="password">
                    {({ field }: any) => (
                      <input
                        {...field}
                        type={showPassword ? "text" : "password"}
                        className="w-full mt-1 px-4 py-2 rounded-xl"
                        placeholder="Please create a new password"
                      />
                    )}
                  </Field>
                  <button
                    type="button"
                    className="absolute right-3 top-[40px] text-gray-400"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <img src="svg/eye-off.svg" />
                    ) : (
                      <img src="svg/eye.svg" />
                    )}
                  </button>
                  <ErrorMessage
                    name="password"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>
                <div className="relative">
                  <label className="text-[#E2E8F0] text-[14px]">
                    Confirm Password
                  </label>
                  <Field name="confirmPassword">
                    {({ field }: any) => (
                      <input
                        {...field}
                        type={showConfirm ? "text" : "password"}
                        className="w-full mt-1 px-4 py-2 rounded-xl"
                        placeholder="Please confirm your new password"
                      />
                    )}
                  </Field>
                  <button
                    type="button"
                    className="absolute right-3 top-[40px] text-gray-400"
                    onClick={() => setShowConfirm(!showConfirm)}
                  >
                    {showConfirm ? (
                      <img src="svg/eye-off.svg" />
                    ) : (
                      <img src="svg/eye.svg" />
                    )}
                  </button>
                  <ErrorMessage
                    name="confirmPassword"
                    component="div"
                    className="text-red-500 text-xs mt-1"
                  />
                </div>
                <label className="flex items-center gap-3 cursor-pointer text-[14px] text-[#CBD5E1]">
                  <Field
                    type="checkbox"
                    name="acceptTerms"
                    className="accent-[#4A84FF] w-4 h-4"
                  />
                  I agree to the Terms and Conditions
                </label>
                <ErrorMessage
                  name="acceptTerms"
                  component="div"
                  className="text-red-500 text-xs mt-1"
                />
                {/* BUTTON */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full signup-button py-2 rounded-[10px] font-medium text-white"
                >
                  {isSubmitting ? "Signing up..." : "Sign Up"}
                </button>
                {/* SIGN IN LINK */}
                <p className="text-center text-[14px] text-gray-400">
                  Have an account already?{" "}
                  <a href="/login" className="text-[#4A84FF] hover:underline">
                    Sign in
                  </a>
                </p>
              </Form>
            )}
          </Formik>
        </div>
        {/* ---- RIGHT SIDE IMAGE ---- */}
        <div className="hidden lg:block col-span-6 h-[640px]">
          <img
            src="/Signup.png"
            alt="Workflow preview"
            className="h-full rounded-xl "
          />
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
