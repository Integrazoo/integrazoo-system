'use client'
import { useEffect, useState } from "react";

export default  function Weighings() {
    const [weighings, setWeighings] = useState();

    useEffect( ()=> {
        const fetchData = async () => {
            const response = await fetch('/api/bovinos/pesagens');
        }
        fetchData();
    });

    return (
        <div className="flex justify-center align-middle w-full h-full">
            <h1 className="text-3xl font-bold" >Bem vindo, essa página ainda será implementada no futuro.</h1>
        </div>
    )
}